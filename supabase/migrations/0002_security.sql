-- ─────────────────────────────────────────────────────────────
-- 0002_security.sql — admin check, Row Level Security, storage
--
-- Rules:
--   • Public (anon): read PUBLISHED portfolio items only.
--   • Leads are created by the website's Server Action, which
--     scores them on the server and writes with the secret key.
--     The public cannot read, edit or forge leads directly.
--   • Everything else requires an admin login.
-- ─────────────────────────────────────────────────────────────

-- ── Who is an admin?
-- Admins have app_metadata.role = 'admin'. Only the secret/service
-- key can set app_metadata, so users cannot promote themselves.
create or replace function public.is_admin()
returns boolean language sql stable as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
$$;

-- ── Enable RLS everywhere
alter table public.leads           enable row level security;
alter table public.clients         enable row level security;
alter table public.projects        enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.notes           enable row level security;
alter table public.activity        enable row level security;

-- ── Explicit grants (newer Supabase projects don't auto-grant)
grant usage on schema public to anon, authenticated;
grant select on public.portfolio_items to anon;
grant select, insert, update, delete on
  public.leads, public.clients, public.projects,
  public.portfolio_items, public.notes, public.activity
  to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ── portfolio_items
drop policy if exists "public reads published portfolio" on public.portfolio_items;
create policy "public reads published portfolio" on public.portfolio_items
  for select to anon, authenticated
  using (is_published or public.is_admin());

drop policy if exists "admin manages portfolio" on public.portfolio_items;
create policy "admin manages portfolio" on public.portfolio_items
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ── admin-only tables
do $$
declare t text;
begin
  foreach t in array array['leads', 'clients', 'projects', 'notes', 'activity'] loop
    execute format('drop policy if exists "admin full access" on public.%I', t);
    execute format(
      'create policy "admin full access" on public.%I for all to authenticated
         using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- ── Storage: public bucket for portfolio images & thumbnails
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', true, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "portfolio images are public" on storage.objects;
create policy "portfolio images are public" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'portfolio');

drop policy if exists "admin uploads portfolio images" on storage.objects;
create policy "admin uploads portfolio images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portfolio' and public.is_admin());

drop policy if exists "admin updates portfolio images" on storage.objects;
create policy "admin updates portfolio images" on storage.objects
  for update to authenticated
  using (bucket_id = 'portfolio' and public.is_admin());

drop policy if exists "admin deletes portfolio images" on storage.objects;
create policy "admin deletes portfolio images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio' and public.is_admin());
