-- Requests (gate pass, leave, on duty, certificate) with who has them now; gate passes; scans at the gate.
set search_path = app, public;

-- Who approves what, in order. The row with the highest over_minutes the request exceeds is used, so a
-- "two hours or more also needs the HOD" rule is one more row. Frozen on the request when it is sent.
create table approval_chain (
  type text not null check (type in ('gate_pass','leave','on_duty','certificate')),
  over_minutes int not null default 0 check (over_minutes >= 0),
  steps text[] not null check (steps <@ array['mentor','hod','principal','admin'] and cardinality(steps) > 0),
  primary key (type, over_minutes)
);
insert into approval_chain (type, steps) values
  ('gate_pass', '{mentor}'), ('leave', '{mentor}'), ('on_duty', '{mentor}'), ('certificate', '{admin}');
create trigger audited after insert or update or delete on approval_chain for each row execute function app.audit_row();
delete from setting where key = 'gate_pass_approvers';    -- replaced by the table above

create sequence request_no;
create table request (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default to_char(app.today(), '"MREM/RQ/"YYYY"/"') || lpad(nextval('request_no')::text, 5, '0'),
  type text not null check (type in ('gate_pass','leave','on_duty','certificate')),
  requester_id uuid not null references person,
  status text not null default 'waiting' check (status in ('waiting','approved','declined','cancelled','ready','closed')),
  -- Gate pass: when they leave and when they are due back (null: not returning today). Leave: the first and last day.
  starts_at timestamptz, ends_at timestamptz check (ends_at is null or ends_at > starts_at),
  reason text check (reason in ('family','medical','official','other')),
  detail text check (length(detail) <= 500),
  certificate text check (certificate in ('bonafide','conduct','transfer','other')),
  attachment_path text,
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  check ((type = 'certificate') = (certificate is not null)),
  check (type = 'certificate' or starts_at is not null),
  check (type not in ('leave','on_duty') or ends_at is not null)
);
create index on request (requester_id, created_at desc);
create table request_step (
  request_id uuid not null references request on delete cascade,
  seq int not null,
  role text not null check (role in ('mentor','hod','principal','admin')),
  approver_id uuid references person,                 -- null for the office: any office account may act
  state text not null default 'waiting' check (state in ('waiting','current','done','declined','skipped')),
  reviewing_at timestamptz,                            -- the office has taken it up
  decided_by uuid references person, decided_at timestamptz,
  note text check (length(note) <= 300),
  primary key (request_id, seq)
);
create index on request_step (approver_id) where state = 'current';
-- A private line to the mentor. Never on the pass, never at the gate.
create table request_note (request_id uuid primary key references request on delete cascade, body text not null check (length(body) between 1 and 300));

create table pass (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references request,
  student_id uuid not null references person,
  code char(4) not null,                               -- the guard can type it if the camera fails
  valid_from timestamptz not null, valid_to timestamptz,
  state text not null default 'live' check (state in ('live','out','returned','revoked')),
  out_at timestamptz, in_at timestamptz,
  approved_by uuid not null references person, created_at timestamptz not null default now()
);
create unique index live_pass_code on pass (code) where state in ('live','out');
create index on pass (student_id);
-- Public halves of the keys that sign pass QR codes. Private halves stay in the server's secrets, never here.
create table signing_key (key_id text primary key, public_key text not null, valid_from timestamptz not null default now(), valid_to timestamptz);
create table gate_scan (
  id text primary key,                                 -- made on the guard's phone, so a repeat upload changes nothing
  pass_id uuid references pass, code text, direction text not null check (direction in ('out','in')),
  verdict text not null check (verdict in ('valid','not_valid','expired','already_out')),
  scanned_at timestamptz not null, guard_id uuid not null references person,
  received_at timestamptz not null default now()
);
create index on gate_scan (scanned_at);

-- "Live" becomes "expired" when its time passes, without any job having to run.
create function app.pass_state(p pass) returns text language sql stable as $$
  select case when p.state = 'live' and (p.valid_to < now() or (p.valid_to is null and (p.valid_from at time zone 'Asia/Kolkata')::date < app.today()))
    then 'expired' else p.state end
$$;

create function app.approver(student uuid, step text) returns uuid language sql stable security definer set search_path = app as $$
  select case step
    when 'mentor' then (select mentor_id from mentor_link where student_id = student)
    when 'hod' then (select p.id from person p join role_grant g on g.person_id = p.id and g.role = 'hod'
                     where p.department_id = (select department_id from person where id = student) limit 1)
    when 'principal' then (select person_id from role_grant where role = 'principal' limit 1) end
$$;

-- Does this step belong to the person signed in, in the role they are using?
create function app.step_mine(step text, approver uuid) returns boolean language sql stable security definer set search_path = app as $$
  select case step
    when 'mentor' then approver = app.uid() and app.is('faculty','hod')
    when 'hod' then approver = app.uid() and app.is('hod')
    when 'principal' then approver = app.uid() and app.is('principal')
    when 'admin' then app.is('admin') else false end
$$;
create function app.decides(r uuid) returns boolean language sql stable security definer set search_path = app as
  $$ select exists (select 1 from request_step s where s.request_id = r and s.state = 'current' and app.step_mine(s.role, s.approver_id)) $$;
-- Has this request reached the person signed in, as an approver?
create function app.on_route(r uuid) returns boolean language sql stable security definer set search_path = app as
  $$ select exists (select 1 from request_step s where s.request_id = r and s.state not in ('waiting','skipped') and app.step_mine(s.role, s.approver_id)) $$;

create function app.ask(p_type text, p_starts timestamptz default null, p_ends timestamptz default null, p_reason text default null,
  p_detail text default null, p_note text default null, p_certificate text default null, p_attachment text default null) returns uuid
language plpgsql security definer set search_path = app as $$
declare
  me uuid := app.uid(); r uuid; route text[]; step text; i int := 0; who uuid;
  minutes numeric := case when p_starts is null then 0 when p_ends is null then 1e9 else extract(epoch from p_ends - p_starts) / 60 end;
  used int; lim int := (select (value #>> '{}')::int from setting where key = 'monthly_pass_limit');
begin
  if not app.is('student') then raise exception using errcode = '42501', message = 'Only a student can ask for this'; end if;
  select c.steps into route from approval_chain c where c.type = p_type and c.over_minutes <= minutes order by c.over_minutes desc limit 1;
  if route is null then raise exception using errcode = '22023', message = 'Nobody is set to approve this yet. Visit the office'; end if;
  if p_type = 'gate_pass' then
    perform pg_advisory_xact_lock(hashtext(me::text));      -- two taps at once cannot both use the last pass
    if app.on_hold(me, 'gate_pass') then raise exception using errcode = '22023', message = 'A hold is on your account. See Classes'; end if;
    select count(*) into used from request where requester_id = me and type = 'gate_pass' and status in ('waiting','approved','closed')
      and date_trunc('month', created_at at time zone 'Asia/Kolkata') = date_trunc('month', now() at time zone 'Asia/Kolkata');
    if lim is not null and used >= lim then raise exception using errcode = '22023', message = format('You have used %s of %s passes this month', used, lim); end if;
    if p_starts < now() - interval '10 minutes' then raise exception using errcode = '22023', message = 'The leaving time has passed'; end if;
  end if;

  insert into request (type, requester_id, starts_at, ends_at, reason, detail, certificate, attachment_path)
    values (p_type, me, p_starts, p_ends, p_reason, nullif(trim(p_detail), ''), p_certificate, p_attachment) returning id into r;
  if nullif(trim(p_note), '') is not null then insert into request_note values (r, trim(p_note)); end if;
  foreach step in array route loop
    who := app.approver(me, step);
    if who is null and step <> 'admin' then raise exception using errcode = '22023', message = format('No %s is set for you yet. Visit the office', case step when 'hod' then 'HOD' when 'principal' then 'Principal' else step end); end if;
    i := i + 1;
    insert into request_step (request_id, seq, role, approver_id, state) values (r, i, step, who, case i when 1 then 'current' else 'waiting' end);
    if i = 1 and who is not null then perform app.notify(who, 'A request is waiting for you', '', '/approvals'); end if;
  end loop;
  perform app.audit('request.ask', 'request', r::text, jsonb_build_object('type', p_type));
  return r;
end $$;

create function app.new_code() returns char(4) language plpgsql volatile set search_path = app as $$
declare c text; letters constant text := 'ABCDEFGHJKLMNPQRTUVWXYZ2346789';  -- nothing that reads like another
begin
  loop
    c := '';
    for i in 1..4 loop c := c || substr(letters, 1 + floor(random() * length(letters))::int, 1); end loop;
    exit when not exists (select 1 from pass where code = c and state in ('live','out'));
  end loop;
  return c;
end $$;

-- Approved on-duty counts as present. is_excused guards sheets saved later; excuse corrects sheets already saved.
create function app.is_excused(p_student uuid, p_at timestamptz) returns boolean language sql stable security definer set search_path = app as $$
  select exists (select 1 from request where requester_id = p_student and type = 'on_duty' and status = 'approved' and p_at >= starts_at and p_at < ends_at)
$$;
create function app.excuse(p_student uuid, p_from timestamptz, p_to timestamptz) returns void language sql security definer set search_path = app as $$
  with hit as (
    update attendance_mark m set mark = 'on_duty' from attendance_session s
    where s.id = m.session_id and m.student_id = p_student and m.mark = 'absent'
      and (s.day + s.starts) at time zone 'Asia/Kolkata' >= p_from and (s.day + s.starts) at time zone 'Asia/Kolkata' < p_to
    returning m.session_id)
  insert into attendance_edit (session_id, student_id, from_mark, to_mark, reason, edited_by)
    select session_id, p_student, 'absent', 'on_duty', 'On-duty request approved', app.uid() from hit
$$;

create function app.decide(p_request uuid, p_decision text, p_note text default null) returns text
language plpgsql security definer set search_path = app as $$
declare rq request; cur request_step; nxt request_step; v_note text := nullif(trim(p_note), '');
begin
  select * into rq from request where id = p_request for update;
  if rq.id is null or not app.decides(p_request) then raise exception using errcode = '42501', message = 'This request is not waiting for you'; end if;
  if p_decision not in ('approve','decline') then raise exception using errcode = '22023', message = 'Choose approve or decline'; end if;
  if p_decision = 'decline' and length(coalesce(v_note, '')) < 3 then raise exception using errcode = '22023', message = 'Say why you are declining'; end if;
  select * into cur from request_step where request_id = p_request and state = 'current';
  update request_step set state = case p_decision when 'approve' then 'done' else 'declined' end, decided_by = app.uid(), decided_at = now(), note = v_note
    where request_id = p_request and seq = cur.seq;
  if p_decision = 'decline' then
    update request_step set state = 'skipped' where request_id = p_request and state = 'waiting';
    update request set status = 'declined', closed_at = now() where id = p_request;
  else
    select * into nxt from request_step where request_id = p_request and seq = cur.seq + 1;
    if nxt.request_id is not null then
      update request_step set state = 'current' where request_id = p_request and seq = nxt.seq;
      if nxt.approver_id is not null then perform app.notify(nxt.approver_id, 'A request is waiting for you', '', '/approvals'); end if;
      perform app.audit('request.approve', 'request', p_request::text, jsonb_build_object('step', cur.role));
      return 'waiting';
    end if;
    update request set status = case type when 'certificate' then 'ready' else 'approved' end where id = p_request;
    if rq.type = 'gate_pass' then
      if rq.ends_at <= now() then raise exception using errcode = '22023', message = 'The time for this pass has gone. The student can ask again'; end if;
      insert into pass (request_id, student_id, code, valid_from, valid_to, approved_by)
        values (p_request, rq.requester_id, app.new_code(), greatest(now(), rq.starts_at), rq.ends_at, app.uid());
    elsif rq.type = 'on_duty' then
      perform app.excuse(rq.requester_id, rq.starts_at, rq.ends_at);
    end if;
  end if;
  perform app.audit('request.' || p_decision, 'request', p_request::text, jsonb_build_object('step', cur.role));
  perform app.notify(rq.requester_id, case p_decision when 'approve' then 'Your request was approved' else 'Your request was declined' end, '', '/request/' || p_request);
  return (select status from request where id = p_request);
end $$;

create function app.cancel_request(p_request uuid) returns void language plpgsql security definer set search_path = app as $$
begin
  update request set status = 'cancelled', closed_at = now() where id = p_request and requester_id = app.uid() and status = 'waiting';
  if not found then raise exception using errcode = '22023', message = 'Only a request that is still waiting can be cancelled'; end if;
  update request_step set state = 'skipped' where request_id = p_request and state in ('current','waiting');
  perform app.audit('request.cancel', 'request', p_request::text);
end $$;

-- The office takes a certificate request up, and closes it when the student collects it.
create function app.office_step(p_request uuid, p_action text) returns void language plpgsql security definer set search_path = app as $$
begin
  if not app.is('admin') then raise exception using errcode = '42501', message = 'Only the office does this'; end if;
  if p_action = 'take_up' then
    update request_step set reviewing_at = now() where request_id = p_request and role = 'admin' and state = 'current' and reviewing_at is null;
  elsif p_action = 'collected' then
    update request set status = 'closed', closed_at = now() where id = p_request and type = 'certificate' and status = 'ready';
  else raise exception using errcode = '22023', message = 'Choose take_up or collected'; end if;
  if not found then raise exception using errcode = '22023', message = 'This request has moved on already'; end if;
  perform app.audit('certificate.' || p_action, 'request', p_request::text);
end $$;

/** One scan from a guard's phone. Returns what the server decided: the phone may have been offline and behind. */
create function app.record_scan(p_id text, p_pass uuid, p_code text, p_direction text, p_verdict text, p_at timestamptz) returns text
language plpgsql security definer set search_path = app as $$
declare p pass; v text := p_verdict;
begin
  if not app.is('guard') then raise exception using errcode = '42501', message = 'Only the gate records scans'; end if;
  select verdict into v from gate_scan where id = p_id;
  if found then return v; end if;                                                -- already uploaded
  v := p_verdict;
  -- The guard may have typed the code instead of scanning.
  select * into p from pass where id = p_pass or (p_pass is null and code = upper(p_code) and state in ('live','out')) for update;
  if v = 'valid' then
    v := case
      when p.id is null or p.state = 'revoked' then 'not_valid'
      when p_direction = 'in' and p.state = 'live' then 'not_valid'
      when p_direction = 'out' and p.state = 'live' and p_at between p.valid_from - interval '10 minutes' and coalesce(p.valid_to, p_at) then 'valid'
      when p_direction = 'out' and p.state = 'live' then 'expired'
      when p_direction = 'in' and p.state = 'out' then 'valid'
      else 'already_out' end;
    if v = 'valid' and p_direction = 'out' then update pass set state = 'out', out_at = p_at where id = p.id;
    elsif v = 'valid' then update pass set state = 'returned', in_at = p_at where id = p.id; end if;
    -- The request is finished when they are back, or when they leave for the day.
    if v = 'valid' and (p_direction = 'in' or p.valid_to is null) then
      update request set status = 'closed', closed_at = p_at where id = p.request_id;
    end if;
  end if;
  insert into gate_scan (id, pass_id, code, direction, verdict, scanned_at, guard_id) values (p_id, p.id, upper(p_code), p_direction, v, p_at, app.uid());
  return v;
end $$;

create function app.revoke_pass(p_pass uuid, p_reason text) returns void language plpgsql security definer set search_path = app as $$
declare st uuid;
begin
  select student_id into st from pass where id = p_pass and state = 'live' for update;
  if st is null then raise exception using errcode = '22023', message = 'Only a pass that has not been used can be revoked'; end if;
  if not (app.is_mentee(st) or app.in_my_dept(st) or app.is('principal')) then raise exception using errcode = '42501', message = 'Only the mentor, HOD or Principal can revoke a pass'; end if;
  update pass set state = 'revoked' where id = p_pass;
  perform app.audit('pass.revoke', 'pass', p_pass::text, jsonb_build_object('reason', trim(p_reason)));
  perform app.notify(st, 'Your gate pass was revoked', 'Speak to your mentor.', '/requests');
end $$;

-- The guard sees whose pass it is, without opening student records.
create function app.pass_holder(p_pass uuid) returns table (name text, roll_no text, section text, programme text)
language sql stable security definer set search_path = app as $$
  select s.name, s.roll_no, e.section_id, c.programme from pass p join person s on s.id = p.student_id
    left join enrolment e on e.student_id = s.id left join section c on c.id = e.section_id
  where p.id = p_pass and app.is('guard') and (p.state = 'out' or (p.valid_from at time zone 'Asia/Kolkata')::date = app.today())
$$;

alter table approval_chain enable row level security;
alter table request enable row level security;
alter table request_step enable row level security;
alter table request_note enable row level security;
alter table pass enable row level security;
alter table signing_key enable row level security;
alter table gate_scan enable row level security;

create policy read on approval_chain for select using (app.uid() is not null);
create policy write on approval_chain for all using (app.is('admin','principal')) with check (app.is('admin','principal'));
-- The student, their parent, and the people it reaches. Nobody browses other people's requests.
create policy read on request for select using (requester_id = app.uid() or app.is_ward(requester_id) or app.on_route(id));
create policy read on request_step for select using (exists (select 1 from request r where r.id = request_id));
create policy read on request_note for select using (
  exists (select 1 from request r where r.id = request_id and r.requester_id = app.uid())
  or exists (select 1 from request_step s where s.request_id = request_note.request_id and s.role = 'mentor' and s.state not in ('waiting','skipped') and app.step_mine(s.role, s.approver_id)));
create policy read on pass for select using (
  student_id = app.uid() or app.is_ward(student_id) or app.is_mentee(student_id) or app.in_my_dept(student_id) or app.is('principal','admin')
  or (app.is('guard') and (state = 'out' or (valid_from at time zone 'Asia/Kolkata')::date = app.today())));
create policy read on signing_key for select using (app.uid() is not null);
create policy read on gate_scan for select using (guard_id = app.uid() or app.is('guard','principal','admin'));

grant insert, update, delete on approval_chain to mrem_app;
grant select on approval_chain, request, request_step, request_note, pass, signing_key, gate_scan to mrem_app;
grant execute on function app.pass_state, app.pass_holder, app.step_mine, app.decides, app.on_route, app.ask, app.decide, app.cancel_request, app.office_step, app.record_scan, app.revoke_pass to mrem_app;
