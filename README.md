# GoTuk website

Marketing site for [GoTuk](https://gotuk.pt) — Lisbon on-demand tuk-tuk mobility — with PT/EN pages, SEO, and an `/admin` Studio so editors can reshape copy.

## What’s included

- Public site: Home, GoTukers, Guides, About, Contact (PT + EN)
- SEO: metadata, Open Graph, Twitter cards, `sitemap.xml`, `robots.txt`, JSON-LD, hreflang
- `/admin` Studio with email auth (`@gotuk.pt` or `@frotaweb.com`) + verification email
- **Lovable hybrid**: Studio keeps GoTuk auth + D1; chat/preview runs through the Lovable API (`LOVABLE_API_KEY`)
- **Cloudflare D1** for Studio accounts + per-user Lovable project mapping (local SQLite with `npm run dev`)
- Studio chat **image attachments** (local `.data/uploads` or Cloudflare R2 `gotuk-media`)
- Cloudflare Workers deploy via OpenNext (`npm run deploy:cf`)
- Static marketing pages remain in this repo for SEO until you publish from Lovable

## Deploy on Cloudflare (`web.gotuk.pt`)

### 1. Cloudflare login

```bash
npx wrangler login
```

### 2. Create D1 + R2 media bucket

```bash
npx wrangler d1 create gotuk
npx wrangler r2 bucket create gotuk-media
```

Copy the D1 `database_id` into [`wrangler.jsonc`](wrangler.jsonc). The R2 bucket name must match `gotuk-media` (binding `MEDIA`) for Studio image uploads on Cloudflare. Locally, uploads go to `.data/uploads/` without R2.

### 3. Migrate + secrets

```bash
npm run migrate:remote
npx wrangler secret put SESSION_SECRET
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put EMAIL_FROM
npx wrangler secret put LOVABLE_API_KEY  # required for Studio chat/preview
# optional: npx wrangler secret put OPENAI_API_KEY
# optional var: LOVABLE_WORKSPACE_ID in wrangler.jsonc
```

Studio also applies schema with `CREATE TABLE IF NOT EXISTS` on first D1 use (so new tables like `lovable_projects` appear without a manual migrate). Prefer `npm run migrate:remote` in CI/deploy so Wrangler’s migration history stays in sync.

`APP_URL` is already `https://web.gotuk.pt` in `wrangler.jsonc`.

### 4. Deploy

```bash
npm run deploy:cf
```

`npm run build` runs OpenNext Cloudflare and writes `.open-next/worker.js` (required by `npx wrangler preview`). Use `npm run build:next` for a Next-only build.

Worker preview URL: **https://web.gotukapp.workers.dev**

Worker Previews (`npx wrangler preview`) read the `previews` block in [`wrangler.jsonc`](wrangler.jsonc) — not production `vars` / D1. Create a separate D1 (`gotuk-preview`) when you want Preview data isolated from production, then point `previews.d1_databases` at that `database_id`.

### 5. Attach `web.gotuk.pt`

Workers & Pages → **web** → Domains → add **web.gotuk.pt**.

### 6. First editor

1. Open `https://web.gotuk.pt/admin`
2. Register with `@gotuk.pt` or `@frotaweb.com`
3. Confirm via email, then sign in

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

- Site: [http://localhost:3417/pt](http://localhost:3417/pt)
- Admin: [http://localhost:3417/admin](http://localhost:3417/admin)

Local Studio data is stored in `.data/gotuk.sqlite`.

Preview the Worker + local D1:

```bash
npm run migrate:local
npm run preview:cf
```

## Auth notes

- Public pages stay open.
- Studio accounts must use `@gotuk.pt` or `@frotaweb.com` and confirm email.
- Forgot password sends a one-hour reset link to `/admin/reset`.
- Login / register / forgot / reset / generate are rate-limited (D1-backed in production).

## Studio + Lovable

1. Create a Lovable workspace API key (Business/Enterprise).
2. Set `LOVABLE_API_KEY` locally and as a Cloudflare Worker secret.
3. Open `/admin`, sign in, and chat — the right pane embeds the Lovable preview for that account’s project (stored in D1 `lovable_projects`).

Without `LOVABLE_API_KEY`, Studio still loads but chat stays in mock mode.

## Scripts

- `npm run dev` — port 3417
- `npm run build` — Next.js build
- `npm run migrate:local` / `migrate:remote` — D1 migrations
- `npm run deploy:cf` — OpenNext build + Cloudflare Workers deploy
- `npm run preview:cf` — local Workers preview
- `npm run start` / `npm run lint`
