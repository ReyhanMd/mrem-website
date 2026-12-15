-- Student and staff details.
set search_path = app, public;

-- From here on, a new function can be called by nobody until it is granted by name.
-- No "in schema": PostgreSQL ignores a per-schema revoke of a right that is granted globally.
alter default privileges revoke execute on functions from public;

-- A pooled connection that served someone earlier reads back '' rather than null for the claims, and ''::jsonb fails.
create or replace function app.uid() returns uuid language sql stable as
  $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid $$;
create or replace function app.is(variadic roles text[]) returns boolean language sql stable security definer set search_path = app as $$
  select exists (select 1 from role_grant g where g.person_id = app.uid()
    and g.role = nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role' and g.role = any(roles)) $$;
create or replace function app.audit(action text, entity text, entity_id text, detail jsonb default '{}')
returns void language sql security definer set search_path = app as $$
  insert into audit_log (actor_id, actor_role, action, entity, entity_id, detail)
  values (app.uid(), nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', action, entity, entity_id, detail)
$$;

-- PostgreSQL looks in a session's temporary tables first, even inside a security definer function, so a temporary
-- "role_grant" could stand in for the real one. No app role may make temporary tables.
do $$ begin execute format('revoke temporary on database %I from public', current_database()); end $$;

-- "II B.Tech · ECE · Section A": the programme and year belong to the section.
alter table section add column programme text, add column year int check (year between 1 and 5), add column label text;

-- What the college keeps about a student. Never caste, religion, Aadhaar or income: the import drops those columns.
create table student_profile (
  student_id uuid primary key references person on delete cascade,
  admission_no text unique,
  batch int check (batch between 2000 and 2100),            -- year of admission
  semester int check (semester between 1 and 10),
  gender text check (gender in ('female','male','other')),
  date_of_birth date,
  blood_group text check (blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  residence text not null default 'day_scholar' check (residence in ('day_scholar','hostel')),
  hostel_room text,
  bus_route text,
  photo_path text,
  status text not null default 'active' check (status in ('active','detained','discontinued','graduated')),
  updated_at timestamptz not null default now()
);
-- Contact details are kept apart because fewer people may read them.
create table student_contact (
  student_id uuid primary key references person on delete cascade,
  phone text, email text, address text,
  updated_at timestamptz not null default now()
);
create table guardian (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references person on delete cascade,
  name text not null, relation text not null,
  phone text, email text,
  is_primary boolean not null default false
);
create unique index one_primary_guardian on guardian (student_id) where is_primary;
create table staff_profile (
  person_id uuid primary key references person on delete cascade,
  designation text, phone text, email text, joined_on date,
  updated_at timestamptz not null default now()
);

-- Today at the college, whatever the server's clock zone.
create function app.today() returns date language sql stable as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

-- Records who changed a row and which columns, never the values: they are personal.
create function app.audit_row() returns trigger language plpgsql security definer set search_path = app as $$
declare
  was jsonb := case when tg_op = 'INSERT' then '{}' else to_jsonb(old) end;
  is_ jsonb := case when tg_op = 'DELETE' then '{}' else to_jsonb(new) end;
  r jsonb := was || is_;
  cols jsonb;
begin
  select jsonb_agg(k order by k) into cols from jsonb_object_keys(r) k where is_->k is distinct from was->k;
  if cols is null then return null; end if;
  perform app.audit(tg_table_name || '.' || lower(tg_op), tg_table_name,
    coalesce(r->>'student_id', r->>'person_id', r->>'id', r->>'type'), jsonb_build_object('columns', cols));
  return null;
end $$;

create trigger audited after update or delete on student_profile for each row execute function app.audit_row();
create trigger audited after update or delete on student_contact for each row execute function app.audit_row();
create trigger audited after update or delete on guardian for each row execute function app.audit_row();
create trigger audited after update or delete on staff_profile for each row execute function app.audit_row();

alter table student_profile enable row level security;
alter table student_contact enable row level security;
alter table guardian enable row level security;
alter table staff_profile enable row level security;

create policy read on student_profile for select using (
  student_id = app.uid() or app.is_ward(student_id) or app.is_mentee(student_id)
  or app.in_my_dept(student_id) or app.is('principal','admin'));
create policy read on student_contact for select using (
  student_id = app.uid() or app.is_ward(student_id) or app.is_mentee(student_id) or app.is('admin'));
create policy read on guardian for select using (
  student_id = app.uid() or app.is_ward(student_id) or app.is_mentee(student_id) or app.is('admin'));
create policy read on staff_profile for select using (
  person_id = app.uid() or app.in_my_dept(person_id) or app.is('principal','admin'));

-- Only the office edits these records, from the admin console.
create policy write on student_profile for all using (app.is('admin')) with check (app.is('admin'));
create policy write on student_contact for all using (app.is('admin')) with check (app.is('admin'));
create policy write on guardian for all using (app.is('admin')) with check (app.is('admin'));
create policy write on staff_profile for all using (app.is('admin')) with check (app.is('admin'));

grant select, insert, update, delete on student_profile, student_contact, guardian, staff_profile to mrem_app;
grant execute on function app.today to mrem_app;
