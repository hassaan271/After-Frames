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
