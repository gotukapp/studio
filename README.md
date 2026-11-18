# GoTuk website

Marketing site for [GoTuk](https://gotuk.pt) — Lisbon on-demand tuk-tuk mobility — with PT/EN pages, SEO, and an `/admin` Studio so editors can reshape copy.

## What’s included

- Public site: Home, GoTukers, Guides, About, Contact (PT + EN)
- SEO: metadata, Open Graph, Twitter cards, `sitemap.xml`, `robots.txt`, JSON-LD, hreflang
- `/admin` editor with email auth (`@gotuk.pt` or `@frotaweb.com`) + verification email
- OpenAI when `OPENAI_API_KEY` is set; otherwise mock content edits
- Postgres in production (PGlite locally when `DATABASE_URL` is unset)

## Self-host on `gotuk.pt` (recommended)

Cursor Apps hosting cannot attach your DNS. Deploy this repo yourself:

### 1. Database

Create a Postgres database (Neon, Supabase, RDS, etc.) and keep the connection string ready.

### 2. Email

Create a [Resend](https://resend.com) API key and verify the `gotuk.pt` sending domain so links come from your address.

### 3. Deploy (Vercel example)

1. Import this Git repo into Vercel (or your Node host).
2. Set env vars from [`.env.example`](.env.example):
   - `APP_URL=https://gotuk.pt`
   - `DATABASE_URL`
   - `SESSION_SECRET` (e.g. `openssl rand -base64 32`)
   - `RESEND_API_KEY`
   - `EMAIL_FROM="GoTuk Studio <noreply@gotuk.pt>"`
   - `OPENAI_API_KEY` (optional)
3. Deploy. `npm run build` runs migrations when `DATABASE_URL` is set.
4. In the host dashboard, add domain **gotuk.pt** (and `www` if needed).
5. At your DNS provider, create the records the host shows (usually apex A/ALIAS + `www` CNAME).

### 4. First editor

1. Open `https://gotuk.pt/admin`
2. Create an account with `@gotuk.pt` or `@frotaweb.com`
3. Confirm via the email link, then sign in

## Run locally

```bash
npm install
cp .env.example .env.local
# leave DATABASE_URL empty for local PGlite
npm run dev
```

- Site: [http://localhost:3417/pt](http://localhost:3417/pt)
- Admin: [http://localhost:3417/admin](http://localhost:3417/admin)

Without `RESEND_API_KEY`, registration shows a local verification link in the UI.

## Auth notes

- Public pages stay open.
- Studio accounts must use `@gotuk.pt` or `@frotaweb.com` and confirm email.
- Login / register / generate are rate-limited.
- Accounts live in your Postgres (`users` table), not in Cursor.

## Content edits

Editors use `/admin` chat, then **Export JSON** and replace [`content/site.json`](content/site.json) for permanent updates (commit + redeploy).

## Scripts

- `npm run dev` — port 3417
- `npm run build` — Next build + migrate when `DATABASE_URL` is set
- `npm run start`
- `npm run lint`
