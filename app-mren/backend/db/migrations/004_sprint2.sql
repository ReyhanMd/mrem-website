set search_path = app, public;

create table period (
  id uuid primary key default gen_random_uuid(),
  section_id text not null references section,
  weekday int not null check (weekday between 1 and 6),
  starts time not null, ends time not null check (ends > starts),
  subject_code text not null references subject,
  teacher_id uuid not null references person,
  room text,
  unique (section_id, weekday, starts)
);
create table period_change (
  period_id uuid not null references period on delete cascade,
  day date not null,
  kind text not null check (kind in ('substitute','cancelled')),
  substitute_id uuid references person,
  primary key (period_id, day)
);
create table setting (
  key text primary key, label text not null,
  kind text not null check (kind in ('number','text')),
  value jsonb  -- null until MREM confirms it
);
create table import_batch (
  id uuid primary key default gen_random_uuid(),
  kind text not null, rows jsonb not null, diff jsonb not null,
  created_by uuid not null references person,
  created_at timestamptz not null default now(),
  committed_at timestamptz
);

insert into setting (key, label, kind) values
  ('attendance_threshold', 'Attendance threshold (%)', 'number'),
  ('half_day_rule', 'Half-day rule', 'text'),
  ('monthly_pass_limit', 'Gate passes per month', 'number'),
  ('gate_pass_approvers', 'Who approves a gate pass', 'text');

-- Teacher names are shown on a timetable, without opening the staff records themselves.
create function app.staff_name(p uuid) returns text language sql stable security definer set search_path = app as
  $$ select name from person where id = p and kind = 'staff' and app.uid() is not null $$;
create function app.in_section(s text) returns boolean language sql stable security definer set search_path = app as $$
  select exists (select 1 from enrolment e where e.section_id = s
    and ((e.student_id = app.uid() and app.is('student')) or app.is_ward(e.student_id))) $$;

grant select on period, period_change, setting, import_batch to mrem_app;
grant update (value) on setting to mrem_app;
grant execute on function app.staff_name, app.in_section to mrem_app;
alter table period enable row level security;
alter table period_change enable row level security;
alter table setting enable row level security;
alter table import_batch enable row level security;

create policy read on period for select using (
  app.in_section(section_id)
  or (teacher_id = app.uid() and app.is('faculty','hod'))
  or (app.is('hod') and exists (select 1 from section s where s.id = section_id and s.department_id = app.my_dept()))
  or app.is('principal','admin','exam'));
-- A change is visible to whoever may see its period, plus the person covering it.
create policy read on period_change for select using (
  substitute_id = app.uid() or exists (select 1 from period p where p.id = period_id));
create policy read on setting for select using (app.uid() is not null);
create policy write on setting for update using (app.is('admin','principal')) with check (app.is('admin','principal'));
create policy read on import_batch for select using (app.is('admin'));

create function app.audit_setting() returns trigger language plpgsql security definer set search_path = app as $$
begin
  perform app.audit('setting.change', 'setting', new.key, jsonb_build_object('from', old.value, 'to', new.value));
  return new;
end $$;
create trigger audited after update on app.setting for each row execute function app.audit_setting();
