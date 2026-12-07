# After Frames: studio website + lead system

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind v4 · Supabase · Vercel

**Rebranding:** everything brand-specific (name, colours, logo paths, contact details, services, portfolio
categories, budgets, timelines and lead scoring) lives in [`site.config.ts`](./site.config.ts).
Logo files are in `public/brand/`.

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the values (see checklist)
npm run dev                  # http://localhost:3000
```

The site runs without Supabase: the portfolio shows the 6 sample items from
`src/content/sample-portfolio.ts`, and the enquiry form shows a "not connected yet" message.

## Supabase setup checklist

1. **Create a project** at supabase.com. Pick a region close to your users (Mumbai `ap-south-1` for India).
2. **Run the SQL** in *SQL Editor*, in this order:
   **Easiest:** paste `supabase/setup.sql` (all of the below in one file) and click Run. Or run them one by one:
   1. `supabase/migrations/0001_schema.sql`: tables, enums, triggers
   2. `supabase/migrations/0002_security.sql`: RLS policies, `is_admin()`, the `portfolio` storage bucket
   3. `supabase/migrations/0003_leads_board.sql`: note activity log, `grant_admin()` helper
   4. `supabase/seed.sql`: 6 sample portfolio items (regenerate with `npm run seed:generate`)
3. **Copy your keys** from *Project Settings → API Keys* into `.env.local`:
   | Variable | Where |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_…`), or the legacy anon key |
   | `SUPABASE_SECRET_KEY` | Secret key (`sb_secret_…`), or the legacy service_role key. **Server only.** |
   | `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally, your domain in production |
4. **Restart** `npm run dev` (environment variables and image domains are read at startup).
5. **Test:**
   - `/portfolio` shows the seeded items (from the database now, not the fallback).
   - Submit the form on `/contact`, then check *Table Editor → leads* for a row with `score` filled in.
     Example: budget ₹2–5 lakh + "Within 2 weeks" → score 95 (Hot).
   - In *Table Editor → portfolio_items*, set one item's `is_published` to false. It disappears from the
     site within the cache window (1 hour; instant once the Phase 3 manager is built).
6. **Turn off public sign-ups** (*Authentication → Sign In / Providers → "Allow new users to sign up"* off).
   Needed before Phase 2.
7. **Deploy to Vercel:** import the repo, set **Root Directory** to `after-frames`, add the same 4 env vars,
   and set `NEXT_PUBLIC_SITE_URL` to your real domain.

## Admin area (Phase 2)

1. *Authentication → Users → Add user*: create your admin with email + password (tick "Auto confirm").
2. In *SQL Editor* run: `select public.grant_admin('you@example.com');`
3. Sign in at `/admin` (the role is read at sign-in, so sign out and back in after granting).

`/admin/leads` is a kanban board (New → Contacted → Proposal sent → Won / Lost):
- Drag cards between columns on desktop. On mobile, open a card and use the **Stage** dropdown.
- Open a card to see the score breakdown, contact links, follow-up date (quick +1 day, +2 days, +1 week), lost reason and notes.
- Use **Hot only** and the search box to filter. Overdue follow-ups are shown in red.

Security: `src/proxy.ts` sends signed-out visitors to the login page. Every admin page and Server Action
re-checks the admin role (`src/lib/auth.ts`), and RLS (`is_admin()`) protects the data in the database.

## Clients, portfolio manager and dashboard (Phase 3)

- **Dashboard** (`/admin`): new leads this month (compared with last month), open hot leads, conversion rate
  (won ÷ all leads, plus win rate on closed deals), active clients, a pipeline bar, follow-ups due, the hottest
  leads and recent activity.
- **Clients** (`/admin/clients`): open a Won lead on the board and click **Convert to client**. This creates
  the client and a first project. You can also add clients manually. On each client page you can edit contact
  details and status (Active, On hold, Past), add projects (status, amount in INR/USD/GBP/EUR, start and due
  dates) and keep notes. The lead's notes and original enquiry are shown alongside.
- **Portfolio manager** (`/admin/portfolio`): add, edit, publish or unpublish, feature on the home page,
  reorder (the order here is the order on the site) and delete items. Images upload to the Supabase `portfolio`
  bucket. Videos are YouTube/Vimeo links only. Changes appear on the live site immediately.

## Automations (Phase 4)

| Automation | When | How |
|---|---|---|
| Hot-lead alert (email + WhatsApp) | Seconds after a lead scoring 80+ arrives | Sent from the enquiry Server Action; the daily job retries any that failed |
| Auto follow-up email to the lead | Daily at 10:00 IST, for leads still **New**, never contacted, 2–14 days old | `/api/cron/daily`; sent once per lead, logged as a note |
| Weekly pipeline summary | Mondays 09:00 IST | `/api/cron/weekly` |

Everything runs on Vercel and Supabase, so your laptop can be off. Schedules are in `vercel.json`, and the
email wording and timings are in `site.config.ts → automation`. The dashboard's **Automations** panel shows
what's configured and has **Send test alert**, **Run follow-ups now** and **Send weekly summary now** buttons.
"Mark contacted" (or moving a lead out of New) stops the auto follow-up for that lead.

### Setup
1. **Resend:** create an account and add and verify your domain (DNS records), then create an API key.
   Set `RESEND_API_KEY`, `EMAIL_FROM` (an address on the verified domain) and `ALERT_EMAIL_TO`.
   Until the domain is verified, Resend only delivers to your own account email.
2. **WhatsApp (optional):** in Meta for Developers, create an app and add WhatsApp to get the Phone number ID
   and an access token (use a *System User* permanent token for production). Create a template, e.g.
   `hot_lead_alert` (Utility) with the body `{{1}}`, and wait for approval. Set the `WHATSAPP_*` variables.
3. **CRON_SECRET:** a long random string. It's already generated in `.env.local`; add the same value in Vercel.

### Deploy to Vercel
1. Push the `after-frames` folder to a GitHub repository.
2. In Vercel, add a new project from that repo. Set **Root Directory** to `after-frames` if the repo contains the parent folder.
3. Add every variable from `.env.local` under *Settings → Environment Variables*, and set `NEXT_PUBLIC_SITE_URL`
   to your real domain (it's used in email links).
4. Deploy. The crons in `vercel.json` are registered automatically and are listed under *Settings → Cron Jobs*.
5. Vercel's Hobby (free) plan runs crons once a day, at some point within the scheduled hour. That's why the
   follow-up runs daily (a lead gets it 2–3 days after enquiring). For hourly checks, upgrade to Pro or call
   `/api/cron/daily` from Supabase `pg_cron` with the same Bearer secret.

Test a cron locally (with `npm run dev` running):
```bash
curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/daily
```

## Lead scoring

`score = round(0.5 × budget points + 0.5 × timeline points)`, Hot at **80 or more**. The points and weights
are in `site.config.ts`. Scores are calculated on the server (`src/lib/leads/actions.ts`) and saved with
the secret key, so visitors can't send a fake score.

## Project map

```
site.config.ts                 all branding + scoring rules
supabase/migrations/           schema + security (run in order)
supabase/seed.sql              generated from src/content/sample-portfolio.ts
src/app/(site)/                public pages: home, services, portfolio, about, contact
src/app/admin/                 Phase 2–3 (placeholder)
src/components/                ui, layout, portfolio, enquiry, motion
src/lib/leads/                 scoring, zod schema, Server Action
src/lib/portfolio/             cached queries (tag "portfolio"), cover images
src/lib/supabase/              public (cached reads), service (server-only), server/browser (Phase 2)
```
