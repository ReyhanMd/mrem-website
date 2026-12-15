-- Circulars with read receipts, the campus calendar, and in-app notifications.
set search_path = app, public;

create table circular (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 3 and 120),
  body text not null,
  sender text not null,                                   -- "Examination Branch"
  category text not null default 'general' check (category in ('exams','academic','events','general')),
  urgent boolean not null default false,
  must_confirm boolean not null default false,
  attachments jsonb not null default '[]' check (jsonb_typeof(attachments) = 'array'),   -- [{"name", "path"}]
  -- Who it goes to. Null means everyone.
  to_roles text[], to_department text references department, to_year int, to_section text references section,
  published_by uuid not null references person,
  published_at timestamptz not null default now()
);
create index on circular (published_at desc);
create table circular_receipt (
  circular_id uuid not null references circular on delete cascade,
  person_id uuid not null references person on delete cascade,
  read_at timestamptz not null default now(),
  primary key (circular_id, person_id)
);
create table calendar_event (
  id uuid primary key default gen_random_uuid(),
  title text not null, day date not null, starts time, place text,
  kind text not null check (kind in ('exam','event','holiday','deadline')),
  to_roles text[], to_department text references department,
  created_by uuid not null references person
);
create index on calendar_event (day);
-- Words here can show on a locked phone: never a name, a place or a reason.
create table notification (
  id bigint generated always as identity primary key,
  person_id uuid not null references person on delete cascade,
  title text not null, body text not null default '', link text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index on notification (person_id, created_at desc);

-- Does a notice sent to these people reach the person signed in, in the role they are using?
create function app.my_sections() returns setof text language sql stable security definer set search_path = app as $$
  select s.id from section s where app.in_section(s.id)
    or (app.is('faculty','hod') and exists (select 1 from period p where p.section_id = s.id and p.teacher_id = app.uid()))
    or (app.is('hod') and s.department_id = app.my_dept())
$$;
create function app.addressed(roles text[], dept text, yr int, sect text) returns boolean
language sql stable security definer set search_path = app as $$
  select app.uid() is not null
    and (roles is null or app.is(variadic roles))
    and (dept is null or app.my_dept() = dept
      or exists (select 1 from parent_link l join person p on p.id = l.student_id where app.is('parent') and l.parent_id = app.uid() and p.department_id = dept))
    and (yr is null or exists (select 1 from section s where s.year = yr and s.id in (select app.my_sections())))
    and (sect is null or sect in (select app.my_sections()))
$$;

create function app.notify(person uuid, title text, body text default '', link text default null) returns void
language sql security definer set search_path = app as $$
  insert into notification (person_id, title, body, link) values (person, title, body, link)
$$;

alter table circular enable row level security;
alter table circular_receipt enable row level security;
alter table calendar_event enable row level security;
alter table notification enable row level security;

create policy read on circular for select using (
  app.addressed(to_roles, to_department, to_year, to_section) or published_by = app.uid() or app.is('principal','admin'));
-- The office, the Principal and the Examination Branch write to anyone; an HOD writes to their own department.
create policy publish on circular for insert with check (
  published_by = app.uid() and (app.is('admin','principal','exam') or (app.is('hod') and to_department = app.my_dept())));
create policy read on circular_receipt for select using (
  person_id = app.uid() or exists (select 1 from circular c where c.id = circular_id and c.published_by = app.uid()) or app.is('principal','admin'));
create policy confirm on circular_receipt for insert with check (
  person_id = app.uid() and exists (select 1 from circular c where c.id = circular_id));
create policy read on calendar_event for select using (app.addressed(to_roles, to_department, null, null) or app.is('principal','admin'));
create policy write on calendar_event for all using (app.is('admin','principal','exam')) with check (app.is('admin','principal','exam') and created_by = app.uid());
create policy read on notification for select using (person_id = app.uid());
create policy mark_read on notification for update using (person_id = app.uid()) with check (person_id = app.uid());

grant select on circular, circular_receipt, calendar_event, notification to mrem_app;
grant insert on circular, circular_receipt to mrem_app;
grant insert, update, delete on calendar_event to mrem_app;
grant update (read_at) on notification to mrem_app;
grant execute on function app.addressed to mrem_app;
