-- The only way to write the log. No role holds insert, update or delete on it.
create function app.audit(action text, entity text, entity_id text, detail jsonb default '{}')
returns void language sql security definer set search_path = app as $$
  insert into audit_log (actor_id, actor_role, action, entity, entity_id, detail)
  values (app.uid(), current_setting('request.jwt.claims', true)::jsonb ->> 'role', action, entity, entity_id, detail)
$$;
revoke execute on function app.audit from public;

create function app.audit_immutable() returns trigger language plpgsql as
  $$ begin raise exception 'audit log is append-only'; end $$;
create trigger no_change before update or delete on app.audit_log for each row execute function app.audit_immutable();
