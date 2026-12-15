-- The API connects as owner, then per request switches to mrem_app and sets the claims,
-- the same shape Supabase uses, so these policies carry over.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'mrem_app') then create role mrem_app nologin; end if;
end $$;

create function app.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid $$;

-- Active role counts only if it is also granted (ADR A9).
create function app.is(variadic roles text[]) returns boolean language sql stable security definer set search_path = app as $$
  select exists (select 1 from role_grant g where g.person_id = app.uid()
    and g.role = current_setting('request.jwt.claims', true)::jsonb ->> 'role' and g.role = any(roles)) $$;

create function app.my_dept() returns text language sql stable security definer set search_path = app as
  $$ select department_id from person where id = app.uid() $$;
create function app.is_ward(s uuid) returns boolean language sql stable security definer set search_path = app as
  $$ select app.is('parent') and exists (select 1 from parent_link where parent_id = app.uid() and student_id = s) $$;
create function app.is_mentee(s uuid) returns boolean language sql stable security definer set search_path = app as
  $$ select app.is('faculty') and exists (select 1 from mentor_link where mentor_id = app.uid() and student_id = s) $$;
create function app.in_my_dept(p uuid) returns boolean language sql stable security definer set search_path = app as
  $$ select app.is('hod') and exists (select 1 from person where id = p and department_id = app.my_dept()) $$;

grant usage on schema app to mrem_app;
grant select on all tables in schema app to mrem_app;
grant execute on all functions in schema app to mrem_app;

alter table app.department enable row level security;
alter table app.section enable row level security;
alter table app.subject enable row level security;
alter table app.person enable row level security;
alter table app.role_grant enable row level security;
alter table app.enrolment enable row level security;
alter table app.mentor_link enable row level security;
alter table app.parent_link enable row level security;
alter table app.audit_log enable row level security;

create policy read_all on app.department for select using (app.uid() is not null);
create policy read_all on app.section for select using (app.uid() is not null);
create policy read_all on app.subject for select using (app.uid() is not null);

create policy read on app.person for select using (
  id = app.uid() or app.is_ward(id) or app.is_mentee(id) or app.in_my_dept(id)
  or app.is('principal','admin') or (app.is('exam','library') and kind = 'student'));
create policy read on app.role_grant for select using (person_id = app.uid() or app.is('admin'));
create policy read on app.enrolment for select using (
  student_id = app.uid() or app.is_ward(student_id) or app.is_mentee(student_id)
  or app.in_my_dept(student_id) or app.is('principal','admin','exam'));
create policy read on app.mentor_link for select using (
  student_id = app.uid() or (mentor_id = app.uid() and app.is('faculty'))
  or app.in_my_dept(student_id) or app.is('principal','admin'));
create policy read on app.parent_link for select using (parent_id = app.uid() or app.is('admin'));
create policy read on app.audit_log for select using (app.is('principal','admin'));
