-- Anti-ragging alerts and complaints, and grievances.
-- Every notification sent from here is blank of names, places and reasons: it may show on a locked phone.
set search_path = app, public;

-- Squad and committee membership is a duty a person holds, on top of their role (UGC Regulations 2009).
create table duty (
  person_id uuid not null references person on delete cascade,
  duty text not null check (duty in ('anti_ragging_squad','anti_ragging_committee')),
  on_duty boolean not null default false,                -- told the moment an alert is raised
  primary key (person_id, duty)
);
create trigger audited after insert or update or delete on duty for each row execute function app.audit_row();
create function app.has_duty(variadic d text[]) returns boolean language sql stable security definer set search_path = app as
  $$ select exists (select 1 from duty where person_id = app.uid() and duty = any(d)) $$;

-- ---- Get help now ------------------------------------------------------------------------------

create sequence safety_no;
create table safety_alert (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default to_char(app.today(), '"MREM/AR/"YYYY"/"') || lpad(nextval('safety_no')::text, 4, '0'),
  student_id uuid not null references person,
  place text not null check (place in ('classroom','labs','library','canteen','hostel','college_bus','grounds_parking','elsewhere')),
  place_detail text check (length(place_detail) <= 200),
  state text not null default 'open' check (state in ('open','on_the_way','safe','resolved')),
  raised_at timestamptz not null default now(),
  closed_at timestamptz
);
create index on safety_alert (state, raised_at);
create table safety_alert_step (
  id bigint generated always as identity primary key,
  alert_id uuid not null references safety_alert on delete cascade,
  at timestamptz not null default now(),
  actor_id uuid not null references person,
  kind text not null check (kind in ('raised','on_the_way','safe','resolved')),
  note text check (length(note) <= 500)
);
create index on safety_alert_step (alert_id);

create function app.raise_alert(p_place text, p_detail text default null) returns uuid
language plpgsql security definer set search_path = app as $$
declare a uuid; p uuid;
begin
  if not app.is('student') then raise exception using errcode = '42501', message = 'Only a student can raise this alert'; end if;
  insert into safety_alert (student_id, place, place_detail) values (app.uid(), p_place, nullif(trim(p_detail), '')) returning id into a;
  insert into safety_alert_step (alert_id, actor_id, kind) values (a, app.uid(), 'raised');
  for p in select person_id from duty where duty = 'anti_ragging_squad' and on_duty
           union select person_id from role_grant where role = 'principal' loop
    perform app.notify(p, 'A student needs help now', 'Open the app.', '/care/alerts');
  end loop;
  perform app.audit('alert.raise', 'safety_alert', a::text);
  return a;
end $$;

create function app.answer_alert(p_alert uuid, p_kind text, p_note text default null) returns void
language plpgsql security definer set search_path = app as $$
declare al safety_alert;
begin
  select * into al from safety_alert where id = p_alert for update;
  if al.id is null then raise exception using errcode = '22023', message = 'No such alert'; end if;
  if p_kind = 'safe' then
    if al.student_id <> app.uid() then raise exception using errcode = '42501', message = 'Only the student can say they are safe'; end if;
  elsif not (app.has_duty('anti_ragging_squad','anti_ragging_committee') or app.is('principal')) then
    raise exception using errcode = '42501', message = 'Only the anti-ragging squad answers alerts';
  end if;
  if al.state = 'resolved' then raise exception using errcode = '22023', message = 'This alert is already resolved'; end if;
  if p_kind = 'resolved' and length(coalesce(trim(p_note), '')) < 3 then raise exception using errcode = '22023', message = 'Write what was done'; end if;
  insert into safety_alert_step (alert_id, actor_id, kind, note) values (p_alert, app.uid(), p_kind, nullif(trim(p_note), ''));
  update safety_alert set state = case when p_kind = 'on_the_way' and state = 'safe' then 'safe' else p_kind end,
    closed_at = case when p_kind = 'resolved' then now() end where id = p_alert;
  if p_kind <> 'safe' then perform app.notify(al.student_id, case p_kind when 'on_the_way' then 'Someone is on the way' else 'Your alert was closed' end, 'Open the app.', '/care/help'); end if;
  perform app.audit('alert.' || p_kind, 'safety_alert', p_alert::text);
end $$;

-- ---- Written complaints about ragging -----------------------------------------------------------

create sequence complaint_no;
create table ragging_complaint (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default to_char(app.today(), '"MREM/RC/"YYYY"/"') || lpad(nextval('complaint_no')::text, 4, '0'),
  happened_on date, place text, what_happened text not null check (length(what_happened) between 10 and 5000),
  who text check (length(who) <= 1000), witnesses text check (length(witnesses) <= 1000),
  attachment_path text,
  status text not null default 'received' check (status in ('received','inquiry','action_taken','closed')),
  anonymous boolean not null default false,
  created_at timestamptz not null default now()
);
-- The writer is kept apart from the complaint. The committee reads this row only when the writer chose to be named.
create table complaint_writer (
  complaint_id uuid primary key references ragging_complaint on delete cascade,
  person_id uuid not null references person
);
create table complaint_step (
  id bigint generated always as identity primary key,
  complaint_id uuid not null references ragging_complaint on delete cascade,
  at timestamptz not null default now(),
  actor_id uuid references person,                         -- null for the writer's own steps, so an anonymous writer stays unnamed
  status text not null, note text check (length(note) <= 2000),
  for_writer boolean not null default true                 -- false: committee's internal record
);
create index on complaint_step (complaint_id);

create function app.wrote_complaint(c uuid) returns boolean language sql stable security definer set search_path = app as
  $$ select exists (select 1 from complaint_writer where complaint_id = c and person_id = app.uid()) $$;
create function app.handles_complaints() returns boolean language sql stable security definer set search_path = app as
  $$ select app.has_duty('anti_ragging_committee') or app.is('principal') $$;

create function app.file_complaint(p_what text, p_on date default null, p_place text default null, p_who text default null,
  p_witnesses text default null, p_anonymous boolean default false, p_attachment text default null) returns uuid
language plpgsql security definer set search_path = app as $$
declare c uuid; p uuid;
begin
  if app.uid() is null then raise exception using errcode = '42501', message = 'Sign in first'; end if;
  insert into ragging_complaint (what_happened, happened_on, place, who, witnesses, anonymous, attachment_path)
    values (trim(p_what), p_on, nullif(trim(p_place), ''), nullif(trim(p_who), ''), nullif(trim(p_witnesses), ''), p_anonymous, p_attachment) returning id into c;
  insert into complaint_writer values (c, app.uid());
  insert into complaint_step (complaint_id, status) values (c, 'received');
  for p in select person_id from duty where duty = 'anti_ragging_committee' union select person_id from role_grant where role = 'principal' loop
    perform app.notify(p, 'A complaint is waiting for the committee', '', '/care/complaints');
  end loop;
  -- The log says a complaint was filed, not by whom, when the writer asked not to be named.
  if p_anonymous then insert into audit_log (action, entity, entity_id) values ('complaint.file', 'ragging_complaint', c::text);
  else perform app.audit('complaint.file', 'ragging_complaint', c::text); end if;
  return c;
end $$;

create function app.update_complaint(p_complaint uuid, p_status text, p_note text, p_for_writer boolean default true) returns void
language plpgsql security definer set search_path = app as $$
declare w uuid;
begin
  if not app.handles_complaints() then raise exception using errcode = '42501', message = 'Only the anti-ragging committee or the Principal can do this'; end if;
  if p_status not in ('inquiry','action_taken','closed') then raise exception using errcode = '22023', message = 'Choose inquiry, action_taken or closed'; end if;
  if length(coalesce(trim(p_note), '')) < 3 then raise exception using errcode = '22023', message = 'Write what was done'; end if;
  update ragging_complaint set status = p_status where id = p_complaint and status <> 'closed';
  if not found then raise exception using errcode = '22023', message = 'This complaint is closed'; end if;
  insert into complaint_step (complaint_id, actor_id, status, note, for_writer) values (p_complaint, app.uid(), p_status, trim(p_note), p_for_writer);
  if p_for_writer then
    select person_id into w from complaint_writer where complaint_id = p_complaint;
    perform app.notify(w, 'There is news about your complaint', '', '/care/complaints');
  end if;
  perform app.audit('complaint.' || p_status, 'ragging_complaint', p_complaint::text);
end $$;

-- ---- Grievances to the Principal or the Chairman -------------------------------------------------

create sequence grievance_no;
create table grievance (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default to_char(app.today(), '"MREM/GR/"YYYY"/"') || lpad(nextval('grievance_no')::text, 4, '0'),
  writer_id uuid not null references person,
  addressed_to text not null check (addressed_to in ('principal','chairman')),
  category text not null check (category in ('academics','facilities','hostel_transport','fees','harassment_safety','other')),
  subject text not null check (length(subject) between 3 and 120),
  body text not null check (length(body) between 10 and 5000),
  status text not null default 'received' check (status in ('received','in_review','answered','closed')),
  reopened boolean not null default false,                -- allowed once
  created_at timestamptz not null default now()
);
create table grievance_step (
  id bigint generated always as identity primary key,
  grievance_id uuid not null references grievance on delete cascade,
  at timestamptz not null default now(),
  actor_id uuid not null references person,
  kind text not null check (kind in ('received','in_review','answered','closed','reopened')),
  note text check (length(note) <= 5000)
);
create index on grievance_step (grievance_id);

create function app.write_grievance(p_to text, p_category text, p_subject text, p_body text) returns uuid
language plpgsql security definer set search_path = app as $$
declare g uuid; p uuid;
begin
  if app.uid() is null or app.is('chairman') or (app.is('principal') and p_to <> 'chairman') then
    raise exception using errcode = '42501', message = 'You cannot write this grievance'; end if;
  insert into grievance (writer_id, addressed_to, category, subject, body) values (app.uid(), p_to, p_category, trim(p_subject), trim(p_body)) returning id into g;
  insert into grievance_step (grievance_id, actor_id, kind) values (g, app.uid(), 'received');
  for p in select person_id from role_grant where role = p_to loop perform app.notify(p, 'A grievance is waiting for you', '', '/care/grievances'); end loop;
  perform app.audit('grievance.write', 'grievance', g::text, jsonb_build_object('to', p_to, 'category', p_category));
  return g;
end $$;

-- take_up, answer: the person it is addressed to. settle, reopen: the writer.
create function app.move_grievance(p_grievance uuid, p_action text, p_note text default null) returns void
language plpgsql security definer set search_path = app as $$
declare g grievance; v_kind text; v_note text := nullif(trim(p_note), '');
begin
  select * into g from grievance where id = p_grievance for update;
  if g.id is null then raise exception using errcode = '22023', message = 'No such grievance'; end if;
  if p_action in ('take_up','answer') and not app.is(g.addressed_to) then raise exception using errcode = '42501', message = 'This grievance is not addressed to you'; end if;
  if p_action in ('settle','reopen') and g.writer_id <> app.uid() then raise exception using errcode = '42501', message = 'Only the writer can do this'; end if;
  v_kind := case
    when p_action = 'take_up' and g.status = 'received' then 'in_review'
    when p_action = 'answer' and g.status in ('received','in_review') then 'answered'
    when p_action = 'settle' and g.status = 'answered' then 'closed'
    when p_action = 'reopen' and g.status = 'answered' and not g.reopened then 'reopened' end;
  if v_kind is null then raise exception using errcode = '22023', message = case when p_action = 'reopen' and g.reopened then 'A grievance can be reopened once. Write a new one' else 'This grievance has moved on already' end; end if;
  if p_action in ('answer','reopen') and length(coalesce(v_note, '')) < 3 then raise exception using errcode = '22023', message = case p_action when 'answer' then 'Write your answer' else 'Say what is still wrong' end; end if;
  insert into grievance_step (grievance_id, actor_id, kind, note) values (p_grievance, app.uid(), v_kind, v_note);
  update grievance set status = case v_kind when 'reopened' then 'in_review' else v_kind end, reopened = reopened or v_kind = 'reopened' where id = p_grievance;
  perform app.notify(case when p_action in ('take_up','answer') then g.writer_id
    else (select person_id from role_grant where role = g.addressed_to limit 1) end,
    case v_kind when 'in_review' then 'Your grievance is being looked at' when 'answered' then 'Your grievance has a reply' else 'A grievance was updated' end, '', '/care/grievances');
  perform app.audit('grievance.' || p_action, 'grievance', p_grievance::text);
end $$;

-- The office reads the audit log, but must not learn from it who asked for help or complained.
-- The Principal sees the anti-ragging entries. Grievance entries show to nobody here: one may be to the Chairman.
drop policy read on audit_log;
create policy read on audit_log for select using (
  (app.is('principal','admin') and entity not in ('safety_alert','ragging_complaint','grievance'))
  or (app.is('principal') and entity in ('safety_alert','ragging_complaint')));

alter table duty enable row level security;
alter table safety_alert enable row level security;
alter table safety_alert_step enable row level security;
alter table ragging_complaint enable row level security;
alter table complaint_writer enable row level security;
alter table complaint_step enable row level security;
alter table grievance enable row level security;
alter table grievance_step enable row level security;

-- Students see who the squad is; only the office and the Principal name members.
create policy read on duty for select using (app.uid() is not null);
create policy write on duty for all using (app.is('admin','principal')) with check (app.is('admin','principal'));
-- A member may switch their own duty on and off.
create policy switch on duty for update using (person_id = app.uid()) with check (person_id = app.uid());
create policy read on safety_alert for select using (student_id = app.uid() or app.has_duty('anti_ragging_squad','anti_ragging_committee') or app.is('principal'));
create policy read on safety_alert_step for select using (exists (select 1 from safety_alert a where a.id = alert_id));
create policy read on ragging_complaint for select using (app.wrote_complaint(id) or app.handles_complaints());
create policy read on complaint_writer for select using (
  person_id = app.uid() or (app.handles_complaints() and exists (select 1 from ragging_complaint c where c.id = complaint_id and not c.anonymous)));
create policy read on complaint_step for select using (app.handles_complaints() or (for_writer and app.wrote_complaint(complaint_id)));
-- Only the writer and the person it is written to.
create policy read on grievance for select using (writer_id = app.uid() or app.is(addressed_to));
create policy read on grievance_step for select using (exists (select 1 from grievance g where g.id = grievance_id));

grant select on duty, safety_alert, safety_alert_step, ragging_complaint, complaint_writer, complaint_step, grievance, grievance_step to mrem_app;
grant insert, delete on duty to mrem_app;
grant update (on_duty) on duty to mrem_app;
grant execute on function app.has_duty, app.raise_alert, app.answer_alert, app.wrote_complaint, app.handles_complaints, app.file_complaint, app.update_complaint,
  app.write_grievance, app.move_grievance to mrem_app;
