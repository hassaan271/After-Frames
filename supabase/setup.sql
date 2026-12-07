-- AFTER FRAMES: full setup. Paste this whole file into Supabase SQL Editor and click Run.
-- Generated from supabase/migrations/* + seed.sql. Safe to re-run.

-- ═════ supabase/migrations/0001_schema.sql ═════
-- ─────────────────────────────────────────────────────────────
-- 0001_schema.sql — tables, enums, indexes, triggers
-- Run in Supabase → SQL Editor (or `supabase db push`).
-- ─────────────────────────────────────────────────────────────

create extension if not exists pgcrypto;

-- ── Enums (pipeline states are fixed; brand-specific lists live in site.config.ts)
do $$ begin
  create type public.lead_status as enum ('new', 'contacted', 'proposal_sent', 'won', 'lost');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.client_status as enum ('active', 'on_hold', 'past');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.project_status as enum ('planning', 'in_progress', 'review', 'delivered', 'cancelled');
exception when duplicate_object then null; end $$;

-- ── updated_at helper
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ── leads ────────────────────────────────────────────────────
create table if not exists public.leads (
  id                    uuid primary key default gen_random_uuid(),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),

  -- form fields
  name                  text not null check (char_length(name) between 1 and 120),
  email                 text not null check (char_length(email) between 3 and 254),
  whatsapp              text check (char_length(whatsapp) <= 20),
  service               text not null check (char_length(service) <= 40),
  budget_range          text not null check (char_length(budget_range) <= 40),
  timeline              text not null check (char_length(timeline) <= 40),
  description           text not null check (char_length(description) between 1 and 5000),
  country               text check (char_length(country) <= 2),
  source                jsonb not null default '{}'::jsonb,

  -- score (computed server-side from site.config.ts)
  budget_score          smallint not null default 0 check (budget_score between 0 and 100),
  timeline_score        smallint not null default 0 check (timeline_score between 0 and 100),
  score                 smallint not null default 0 check (score between 0 and 100),

  -- pipeline (Phase 2)
  status                public.lead_status not null default 'new',
  position              double precision not null default 0,
  follow_up_at          date,
  status_changed_at     timestamptz not null default now(),
  last_contacted_at     timestamptz,
  lost_reason           text,

  -- automations (Phase 4)
  hot_alert_sent_at     timestamptz,
  auto_followup_sent_at timestamptz
);

create index if not exists leads_status_position_idx on public.leads (status, position);
create index if not exists leads_created_at_idx      on public.leads (created_at desc);
create index if not exists leads_score_idx           on public.leads (score desc);

drop trigger if exists leads_updated_at on public.leads;
create trigger leads_updated_at before update on public.leads
  for each row execute function public.set_updated_at();

-- keep status_changed_at accurate
create or replace function public.leads_track_status()
returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    new.status_changed_at = now();
  end if;
  return new;
end $$;

drop trigger if exists leads_status_change on public.leads;
create trigger leads_status_change before update of status on public.leads
  for each row execute function public.leads_track_status();

-- ── clients ──────────────────────────────────────────────────
create table if not exists public.clients (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  name        text not null,
  company     text,
  email       text,
  whatsapp    text,
  country     text,
  website     text,
  status      public.client_status not null default 'active',
  lead_id     uuid unique references public.leads (id) on delete set null
);

create index if not exists clients_status_idx on public.clients (status);

drop trigger if exists clients_updated_at on public.clients;
create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();

-- ── projects ─────────────────────────────────────────────────
create table if not exists public.projects (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  client_id     uuid not null references public.clients (id) on delete cascade,
  title         text not null,
  service       text,
  status        public.project_status not null default 'planning',
  amount        numeric(12, 2),
  currency      char(3) check (currency in ('INR', 'USD', 'GBP', 'EUR')),
  start_date    date,
  due_date      date,
  delivered_at  timestamptz
);

create index if not exists projects_client_idx on public.projects (client_id);

drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

-- ── portfolio_items ──────────────────────────────────────────
create table if not exists public.portfolio_items (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title         text not null,
  client_name   text,
  category      text not null,
  tags          text[] not null default '{}',
  summary       text not null default '',
  goal          text not null default '',
  result        text not null default '',
  metrics       jsonb not null default '[]'::jsonb,
  video_url     text check (video_url is null or video_url ~* '^https://(www\.)?(youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com)/'),
  thumbnail_url text,
  gallery       text[] not null default '{}',
  live_url      text,
  year          smallint,
  is_featured   boolean not null default false,
  sort_order    integer not null default 0,
  is_published  boolean not null default false,
  published_at  timestamptz,
  project_id    uuid references public.projects (id) on delete set null
);

create index if not exists portfolio_published_idx on public.portfolio_items (is_published, sort_order);
create index if not exists portfolio_category_idx  on public.portfolio_items (category);

drop trigger if exists portfolio_updated_at on public.portfolio_items;
create trigger portfolio_updated_at before update on public.portfolio_items
  for each row execute function public.set_updated_at();

-- stamp published_at the first time an item goes live
create or replace function public.portfolio_track_publish()
returns trigger language plpgsql as $$
begin
  if new.is_published and new.published_at is null then
    new.published_at = now();
  end if;
  return new;
end $$;

drop trigger if exists portfolio_publish on public.portfolio_items;
create trigger portfolio_publish before insert or update of is_published on public.portfolio_items
  for each row execute function public.portfolio_track_publish();

-- ── notes ────────────────────────────────────────────────────
create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  author_id   uuid references auth.users (id) on delete set null default auth.uid(),
  lead_id     uuid references public.leads (id) on delete cascade,
  client_id   uuid references public.clients (id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 10000),
  constraint notes_one_parent check (num_nonnulls(lead_id, client_id) = 1)
);

create index if not exists notes_lead_idx   on public.notes (lead_id, created_at desc);
create index if not exists notes_client_idx on public.notes (client_id, created_at desc);

-- ── activity (feeds the dashboard's "recent activity") ───────
create table if not exists public.activity (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  actor_id     uuid default auth.uid(),
  entity_type  text not null check (entity_type in ('lead', 'client', 'project', 'portfolio_item', 'note')),
  entity_id    uuid not null,
  action       text not null,
  meta         jsonb not null default '{}'::jsonb
);

create index if not exists activity_created_idx on public.activity (created_at desc);

-- log lead events automatically
create or replace function public.log_lead_activity()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.activity (entity_type, entity_id, action, meta)
    values ('lead', new.id, 'created',
            jsonb_build_object('name', new.name, 'score', new.score, 'service', new.service));
  elsif new.status is distinct from old.status then
    insert into public.activity (entity_type, entity_id, action, meta)
    values ('lead', new.id, 'status_changed',
            jsonb_build_object('name', new.name, 'from', old.status, 'to', new.status));
  end if;
  return new;
end $$;

drop trigger if exists leads_activity on public.leads;
create trigger leads_activity after insert or update of status on public.leads
  for each row execute function public.log_lead_activity();

-- ═════ supabase/migrations/0002_security.sql ═════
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

-- ═════ supabase/migrations/0003_leads_board.sql ═════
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

-- ═════ supabase/seed.sql ═════
-- Generated by scripts/generate-seed.mts — do not edit by hand.
-- Seeds 6 sample portfolio items. Safe to re-run (upserts on slug).

insert into public.portfolio_items
  (id, slug, title, client_name, category, tags, summary, goal, result, metrics,
   video_url, thumbnail_url, gallery, live_url, year, is_featured, sort_order, is_published)
values
  ('00000000-0000-4000-8000-000000000001', 'monsoon-coffee-brand-film', 'Monsoon Coffee: Brand Film', 'Monsoon Coffee Co.', 'video', array['Brand film', 'Colour grade', 'Sound design']::text[], 'A 90-second brand film for a specialty café chain opening its third outlet.', 'Launch the new Bandra outlet with a film that feels premium enough for Instagram ads and in-store screens, built from a single day of footage.', 'The film became the café''s top-performing ad. Opening weekend footfall beat the previous launch by 2.3×.', '[{"label":"Ad views","value":"1.2M"},{"label":"Footfall vs last launch","value":"2.3×"},{"label":"Cost per click","value":"−41%"}]'::jsonb, 'https://www.youtube.com/watch?v=R6MlUcmOul8', null, '{}'::text[], null, 2026, true, 1, true),
  ('00000000-0000-4000-8000-000000000002', 'northwind-saas-explainer', 'Northwind: Product Explainer', 'Northwind Analytics (US)', 'motion', array['Motion graphics', '2D animation', 'Script']::text[], 'A 60-second animated explainer for a US SaaS start-up''s Product Hunt launch.', 'Explain a complex analytics product in under a minute so visitors understand it without a demo call.', 'Landing-page conversion went from 2.1% to 4.8%, and the video was featured in the launch-day newsletter.', '[{"label":"Landing conversion","value":"4.8%"},{"label":"Product Hunt rank","value":"#3"},{"label":"Avg. watch time","value":"52s"}]'::jsonb, 'https://www.youtube.com/watch?v=WhWc3b3KhnY', null, '{}'::text[], null, 2026, true, 2, true),
  ('00000000-0000-4000-8000-000000000003', 'fitlab-reels-series', 'FitLab: 30-Day Reels Series', 'FitLab Gyms', 'reels', array['Reels', 'Short-form', 'Captions']::text[], 'Thirty vertical reels in thirty days for a gym chain''s membership drive.', 'Grow Instagram reach before the January membership push, using footage from the client''s own trainers.', 'The account went from 4k to 31k followers in a month, and January sign-ups beat the target.', '[{"label":"Followers","value":"4k → 31k"},{"label":"Total reach","value":"6.7M"},{"label":"Sign-ups vs target","value":"+38%"}]'::jsonb, 'https://www.youtube.com/watch?v=UXqq0ZvbOnk', null, '{}'::text[], null, 2025, true, 3, true),
  ('00000000-0000-4000-8000-000000000004', 'saffron-table-restaurant-website', 'Saffron Table: Restaurant Website', 'Saffron Table', 'websites', array['Web design', 'Online booking', 'SEO']::text[], 'A fast, mobile-first website with table booking and WhatsApp ordering.', 'Replace a slow template site and the ''DM to book'' process with direct online bookings that work well on mobile.', 'Bookings now come straight from Google. The site loads in under a second on 4G, and phone-call bookings dropped by 60%.', '[{"label":"Online bookings / month","value":"420+"},{"label":"Mobile load time","value":"0.9s"},{"label":"Lighthouse score","value":"98"}]'::jsonb, null, '/seed/saffron-table.svg', array['/seed/saffron-table.svg', '/seed/saffron-table-2.svg']::text[], 'https://example.com', 2026, true, 4, true),
  ('00000000-0000-4000-8000-000000000005', 'kite-and-co-ecommerce', 'Kite & Co.: E-commerce Store', 'Kite & Co. (UK)', 'websites', array['E-commerce', 'Brand', 'Product video']::text[], 'A storefront and launch video for a London stationery brand.', 'Move from Etsy to an owned store without losing sales, and give the brand a more premium feel.', 'The store recovered Etsy revenue within six weeks, with a 31% higher average order value and no marketplace fees.', '[{"label":"Average order value","value":"+31%"},{"label":"Weeks to break even","value":"6"},{"label":"Conversion rate","value":"3.4%"}]'::jsonb, null, '/seed/kite-and-co.svg', array['/seed/kite-and-co.svg', '/seed/kite-and-co-2.svg']::text[], 'https://example.com', 2025, false, 5, true),
  ('00000000-0000-4000-8000-000000000006', 'orbit-festival-aftermovie', 'Orbit Fest: Aftermovie', 'Orbit Music Festival (DE)', 'video', array['Aftermovie', 'Multi-cam', 'Music edit']::text[], 'A three-minute aftermovie cut from 40 hours of multi-camera festival footage.', 'Deliver the aftermovie within 72 hours of the festival so early-bird ticket sales open while the excitement is still fresh.', 'Delivered in 60 hours. Early-bird tickets for next year sold out in nine days.', '[{"label":"Turnaround","value":"60 hrs"},{"label":"Early-bird sell-out","value":"9 days"},{"label":"Views in week one","value":"480k"}]'::jsonb, 'https://www.youtube.com/watch?v=Y-rmzh0PI3c', null, '{}'::text[], null, 2025, false, 6, true)
on conflict (slug) do update set
  title = excluded.title, client_name = excluded.client_name, category = excluded.category,
  tags = excluded.tags, summary = excluded.summary, goal = excluded.goal, result = excluded.result,
  metrics = excluded.metrics, video_url = excluded.video_url, thumbnail_url = excluded.thumbnail_url,
  gallery = excluded.gallery, live_url = excluded.live_url, year = excluded.year,
  is_featured = excluded.is_featured, sort_order = excluded.sort_order, is_published = excluded.is_published;
