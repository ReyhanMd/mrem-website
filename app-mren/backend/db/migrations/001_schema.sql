create schema app;      -- readable data, every table under row-level security
create schema private;  -- never reachable by the app role
set search_path = app, public;

create table department (id text primary key, name text not null);
create table section (id text primary key, department_id text not null references department);
create table subject (code text primary key, name text not null, department_id text not null references department);
create table person (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('student','staff','parent')),
  roll_no text unique, employee_id text unique,
  name text not null,
  department_id text references department,
  created_at timestamptz not null default now()
);
create table role_grant (
  person_id uuid not null references person,
  role text not null check (role in ('student','parent','faculty','hod','principal','chairman','admin','exam','library','tnp','guard')),
  primary key (person_id, role)
);
create table enrolment (student_id uuid primary key references person, section_id text not null references section);
create table mentor_link (student_id uuid primary key references person, mentor_id uuid not null references person);
create table parent_link (parent_id uuid not null references person, student_id uuid not null references person, primary key (parent_id, student_id));
create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid, actor_role text,
  action text not null, entity text not null, entity_id text,
  detail jsonb not null default '{}'
);

create table private.account (
  person_id uuid primary key references app.person,
  login text not null unique,
  password_hash text not null,
  failed_count int not null default 0,
  locked_until timestamptz
);
create table private.session (
  token_hash text primary key,
  person_id uuid not null references app.person on delete cascade,
  role text not null,
  expires_at timestamptz not null
);
