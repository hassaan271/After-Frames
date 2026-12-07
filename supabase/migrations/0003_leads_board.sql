-- ─────────────────────────────────────────────────────────────
-- 0003_leads_board.sql — Phase 2: log notes in activity, admin helper
-- ─────────────────────────────────────────────────────────────

-- Log notes in the activity feed (dashboard, Phase 3)
create or replace function public.log_note_activity()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.activity (entity_type, entity_id, action, meta)
  values (case when new.lead_id is not null then 'lead' else 'client' end,
          coalesce(new.lead_id, new.client_id), 'note_added',
          jsonb_build_object('note_id', new.id));
  return new;
end $$;

drop trigger if exists notes_activity on public.notes;
create trigger notes_activity after insert on public.notes
  for each row execute function public.log_note_activity();

-- Make an existing Supabase Auth user an admin (run as: select public.grant_admin('you@example.com');)
-- Only callable from the SQL editor / secret key, never by site visitors.
create or replace function public.grant_admin(user_email text)
returns text language plpgsql security definer set search_path = public, auth as $$
declare n int;
begin
  update auth.users
     set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
   where lower(email) = lower(user_email);
  get diagnostics n = row_count;
  return case when n = 1 then 'Admin granted to ' || user_email
              else 'No user found with email ' || user_email end;
end $$;

revoke all on function public.grant_admin(text) from public, anon, authenticated;
