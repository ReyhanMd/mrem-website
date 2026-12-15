-- Day-to-day timetable changes; attendance, one sheet per class per day with every later change kept; holds.
set search_path = app, public;

-- ---- Timetable changes ---------------------------------------------------------------------------

-- The HOD's office enters a substitute or a cancelled class, for today or a later day. 'scheduled' undoes it.
create function app.change_period(p_period uuid, p_day date, p_kind text, p_substitute uuid default null) returns void
language plpgsql security definer set search_path = app as $$
declare p period;
begin
  select * into p from period where id = p_period;
  if p.id is null or not (app.is('admin') or (app.is('hod') and exists (select 1 from section s where s.id = p.section_id and s.department_id = app.my_dept()))) then
    raise exception using errcode = '42501', message = 'Only this department''s HOD or the office can change this class'; end if;
  if p_day < app.today() or p.weekday <> extract(isodow from p_day) then raise exception using errcode = '22023', message = 'This class is not on that day'; end if;
  if exists (select 1 from attendance_session where section_id = p.section_id and day = p_day and starts = p.starts) then
    raise exception using errcode = '22023', message = 'Attendance for this class is already marked'; end if;
  if p_kind = 'scheduled' then
    delete from period_change where period_id = p_period and day = p_day;
  elsif p_kind = 'cancelled' then
    insert into period_change values (p_period, p_day, 'cancelled', null)
      on conflict (period_id, day) do update set kind = 'cancelled', substitute_id = null;
  elsif p_kind = 'substitute' then
    if not exists (select 1 from role_grant where person_id = p_substitute and role in ('faculty','hod')) or p_substitute = p.teacher_id then
      raise exception using errcode = '22023', message = 'Choose another teacher'; end if;
    if exists (select 1 from period x left join period_change c on c.period_id = x.id and c.day = p_day
        where x.weekday = p.weekday and x.id <> p.id and x.starts < p.ends and x.ends > p.starts
          and coalesce(c.kind, '') <> 'cancelled' and coalesce(c.substitute_id, x.teacher_id) = p_substitute) then
      raise exception using errcode = '22023', message = 'That teacher has a class at this time'; end if;
    insert into period_change values (p_period, p_day, 'substitute', p_substitute)
      on conflict (period_id, day) do update set kind = 'substitute', substitute_id = excluded.substitute_id;
    perform app.notify(p_substitute, 'You have a class to cover', 'Open the app to see it.', '/classes');
  else raise exception using errcode = '22023', message = 'Choose substitute, cancelled or scheduled'; end if;
  perform app.audit('timetable.' || p_kind, 'period', p_period::text, jsonb_build_object('day', p_day, 'substitute', p_substitute));
end $$;

-- ---- Attendance ----------------------------------------------------------------------------------

-- A sheet keeps its own copy of the class, so importing a new timetable never alters or removes past attendance.
create table attendance_session (
  id uuid primary key default gen_random_uuid(),
  period_id uuid references period on delete set null,
  section_id text not null references section,
  subject_code text not null references subject,
  day date not null, starts time not null, ends time not null,
  marked_by uuid not null references person,
  marked_at timestamptz not null default now(),
  unique (section_id, day, starts)
);
create index on attendance_session (day);
create table attendance_mark (
  session_id uuid not null references attendance_session on delete cascade,
  student_id uuid not null references person,
  mark text not null check (mark in ('present','absent','late','on_duty')),
  primary key (session_id, student_id)
);
create index on attendance_mark (student_id);
create table attendance_edit (
  id bigint generated always as identity primary key,
  session_id uuid not null references attendance_session on delete cascade,
  student_id uuid not null references person,
  from_mark text not null, to_mark text not null,
  reason text not null check (length(reason) >= 3),
  edited_by uuid not null references person,
  edited_at timestamptz not null default now()
);
create index on attendance_edit (session_id);

-- May the person signed in take this class on this day? The teacher, or whoever covers it that day.
create function app.takes_period(p_period uuid, p_day date) returns boolean language sql stable security definer set search_path = app as $$
  select app.is('faculty','hod') and exists (
    select 1 from period p left join period_change c on c.period_id = p.id and c.day = p_day
    where p.id = p_period and p.weekday = extract(isodow from p_day)
      and coalesce(c.kind, '') <> 'cancelled' and coalesce(c.substitute_id, p.teacher_id) = app.uid())
$$;

-- Save one sheet: [{"student": uuid, "mark": "absent"}]. The first save sets it; later saves need a reason and keep
-- a trail. A student on approved on-duty (app.is_excused, in 008) is never saved as absent.
create function app.save_attendance(p_period uuid, p_day date, p_marks jsonb, p_reason text default null) returns int
language plpgsql security definer set search_path = app as $$
declare p period; s uuid; n int; added int; is_first boolean; v_reason text := nullif(trim(p_reason), ''); marks jsonb;
begin
  if not app.takes_period(p_period, p_day) then raise exception using errcode = '42501', message = 'Only the teacher taking this class can mark it'; end if;
  if p_day > app.today() then raise exception using errcode = '22023', message = 'Attendance is marked on or after the day'; end if;
  select * into p from period where id = p_period;
  if exists (select 1 from jsonb_to_recordset(p_marks) m(student uuid, mark text)
      where not exists (select 1 from enrolment e where e.section_id = p.section_id and e.student_id = m.student)) then
    raise exception using errcode = '22023', message = 'A student on the sheet is not in this section'; end if;
  select jsonb_agg(jsonb_build_object('student', m.student, 'mark',
      case when m.mark = 'absent' and app.is_excused(m.student, (p_day + p.starts) at time zone 'Asia/Kolkata') then 'on_duty' else m.mark end))
    into marks from jsonb_to_recordset(p_marks) m(student uuid, mark text);
  if marks is null then raise exception using errcode = '22023', message = 'The sheet is empty'; end if;

  insert into attendance_session (period_id, section_id, subject_code, day, starts, ends, marked_by)
    values (p.id, p.section_id, p.subject_code, p_day, p.starts, p.ends, app.uid())
    on conflict (section_id, day, starts) do nothing returning id into s;
  is_first := s is not null;
  if not is_first then
    select id into s from attendance_session where section_id = p.section_id and day = p_day and starts = p.starts for update;
    if length(coalesce(v_reason, '')) < 3 then raise exception using errcode = '22023', message = 'This sheet is already saved. Give a reason for the change'; end if;
  end if;

  insert into attendance_edit (session_id, student_id, from_mark, to_mark, reason, edited_by)
    select s, o.student_id, o.mark, m.mark, v_reason, app.uid()
    from jsonb_to_recordset(marks) m(student uuid, mark text)
    join attendance_mark o on o.session_id = s and o.student_id = m.student and o.mark <> m.mark;
  get diagnostics n = row_count;
  update attendance_mark o set mark = m.mark from jsonb_to_recordset(marks) m(student uuid, mark text)
    where o.session_id = s and o.student_id = m.student and o.mark <> m.mark;
  insert into attendance_mark select s, m.student, m.mark from jsonb_to_recordset(marks) m(student uuid, mark text) on conflict do nothing;
  get diagnostics added = row_count;
  perform app.audit(case when is_first then 'attendance.mark' else 'attendance.edit' end, 'attendance_session', s::text,
    jsonb_build_object('students', n + added, 'reason', v_reason));
  return n + added;
end $$;

-- ---- Holds ---------------------------------------------------------------------------------------

-- A hold stops a student from the things it covers until it is lifted. Both ends keep who and why.
create table hold (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references person on delete cascade,
  covers text[] not null check (covers <@ array['exams','labs','gate_pass'] and cardinality(covers) > 0),
  reason text not null check (length(reason) >= 3),
  placed_by uuid not null references person, placed_at timestamptz not null default now(),
  lifted_by uuid references person, lifted_at timestamptz, lift_reason text,
  check (lifted_at is null or length(coalesce(lift_reason, '')) >= 3)
);
create index on hold (student_id) where lifted_at is null;

create function app.on_hold(student uuid, what text) returns boolean language sql stable security definer set search_path = app as
  $$ select exists (select 1 from hold where student_id = student and lifted_at is null and what = any(covers)) $$;
-- The student, their parents and their mentor: the people told about a hold.
create function app.student_circle(p_student uuid) returns setof uuid language sql stable security definer set search_path = app as $$
  select p_student union select parent_id from parent_link where student_id = p_student
  union select mentor_id from mentor_link where student_id = p_student
$$;

create function app.place_hold(p_student uuid, p_covers text[], p_reason text) returns uuid
language plpgsql security definer set search_path = app as $$
declare h uuid;
begin
  if not (app.in_my_dept(p_student) or app.is('principal')) then raise exception using errcode = '42501', message = 'Only the HOD or the Principal can place a hold'; end if;
  insert into hold (student_id, covers, reason, placed_by) values (p_student, p_covers, trim(p_reason), app.uid()) returning id into h;
  perform app.audit('hold.place', 'hold', h::text, jsonb_build_object('student', p_student, 'covers', p_covers));
  perform app.notify(x, 'A hold was placed', 'Open the app to see why.', '/classes?view=attendance') from app.student_circle(p_student) x;
  return h;
end $$;

create function app.lift_hold(p_hold uuid, p_reason text) returns void
language plpgsql security definer set search_path = app as $$
declare st uuid;
begin
  select student_id into st from hold where id = p_hold and lifted_at is null for update;
  if st is null then raise exception using errcode = '22023', message = 'This hold is already lifted'; end if;
  if not (app.in_my_dept(st) or app.is('principal')) then raise exception using errcode = '42501', message = 'Only the HOD or the Principal can lift a hold'; end if;
  if length(coalesce(trim(p_reason), '')) < 3 then raise exception using errcode = '22023', message = 'Write why it is lifted'; end if;
  update hold set lifted_by = app.uid(), lifted_at = now(), lift_reason = trim(p_reason) where id = p_hold;
  perform app.audit('hold.lift', 'hold', p_hold::text, jsonb_build_object('student', st));
  perform app.notify(x, 'A hold was lifted', '', '/classes?view=attendance') from app.student_circle(st) x;
end $$;

-- ---- Who sees what -------------------------------------------------------------------------------

alter table attendance_session enable row level security;
alter table attendance_mark enable row level security;
alter table attendance_edit enable row level security;
alter table hold enable row level security;

-- Is this sheet the teacher's own: they marked it, or it is their class and someone covered?
create function app.my_sheet(s uuid) returns boolean language sql stable security definer set search_path = app as $$
  select app.is('faculty','hod') and exists (select 1 from attendance_session a left join period p on p.id = a.period_id
    where a.id = s and (a.marked_by = app.uid() or p.teacher_id = app.uid()))
$$;
create policy read on attendance_session for select using (
  app.in_section(section_id) or app.my_sheet(id) or app.is('principal','admin','exam')
  or (app.is('hod') and exists (select 1 from section s where s.id = section_id and s.department_id = app.my_dept())));
create policy read on attendance_mark for select using (
  student_id = app.uid() or app.is_ward(student_id) or app.is_mentee(student_id) or app.in_my_dept(student_id)
  or app.is('principal','admin','exam') or app.my_sheet(session_id));
create policy read on attendance_edit for select using (
  student_id = app.uid() or app.is_ward(student_id) or app.in_my_dept(student_id) or app.is('principal','admin') or app.my_sheet(session_id));
create policy read on hold for select using (
  student_id = app.uid() or app.is_ward(student_id) or app.is_mentee(student_id) or app.in_my_dept(student_id)
  or app.is('principal','admin','exam'));

grant select on attendance_session, attendance_mark, attendance_edit, hold to mrem_app;
grant execute on function app.change_period, app.takes_period, app.save_attendance, app.place_hold, app.lift_hold, app.my_sheet to mrem_app;
