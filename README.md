# GoTuk website

Marketing site for [GoTuk](https://gotuk.pt) — Lisbon on-demand tuk-tuk mobility — with PT/EN pages, SEO, and an `/admin` Studio so editors can reshape copy.

## What’s included

- Public site: Home, GoTukers, Guides, About, Contact (PT + EN)
- SEO: metadata, Open Graph, Twitter cards, `sitemap.xml`, `robots.txt`, JSON-LD, hreflang
- `/admin` editor with email auth (`@gotuk.pt` or `@frotaweb.com`) + verification email
- OpenAI when `OPENAI_API_KEY` is set; otherwise mock content edits
- Postgres in production (PGlite locally when `DATABASE_URL` is unset)
- Cloudflare Workers deploy via OpenNext (`npm run deploy:cf`)

## Deploy on Cloudflare (`gotuk.pt`)

Cursor Apps cannot attach your DNS. Use Cloudflare Workers + your domain.

### 1. Database

Create Postgres (Neon, Supabase, etc.). On Cloudflare, create a **Hyperdrive** config pointed at that database (Workers → Hyperdrive), then put the Hyperdrive id in [`wrangler.jsonc`](wrangler.jsonc).

### 2. Email

Create a [Resend](https://resend.com) API key and verify `gotuk.pt` as a sending domain.

### 3. Secrets & migrate

```bash
npx wrangler login
npx wrangler secret put SESSION_SECRET
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put EMAIL_FROM
npx wrangler secret put DATABASE_URL   # or rely on Hyperdrive binding only
npx wrangler secret put OPENAI_API_KEY # optional

DATABASE_URL='postgresql://…' npm run migrate
```

`APP_URL` is already set to `https://gotuk.pt` in `wrangler.jsonc` vars.

### 4. Deploy the Worker

```bash
npm run deploy:cf
```

### 5. Attach `gotuk.pt`

1. Cloudflare Dashboard → Workers & Pages → **gotuk** → Settings → Domains & Routes  
2. Add custom domain **gotuk.pt** (and `www` if you want)  
3. If the domain is already on Cloudflare, DNS records are created for you  
4. If DNS is elsewhere, add the records Cloudflare shows, or move the domain to Cloudflare DNS

### 6. First editor

1. Open `https://gotuk.pt/admin`  
2. Register with `@gotuk.pt` or `@frotaweb.com`  
3. Confirm via email, then sign in  

## Run locally

```bash
npm install
cp .env.example .env.local
# leave DATABASE_URL empty for local PGlite
npm run dev
```

- Site: [http://localhost:3417/pt](http://localhost:3417/pt)
- Admin: [http://localhost:3417/admin](http://localhost:3417/admin)

Without `RESEND_API_KEY`, registration shows a local verification link.

Preview the Cloudflare Worker runtime locally:

```bash
npm run preview:cf
```

## Auth notes

- Public pages stay open.
- Studio accounts must use `@gotuk.pt` or `@frotaweb.com` and confirm email.
- Login / register / generate are rate-limited (Postgres-backed when a DB is configured).
- Accounts live in your Postgres (`users` table).

## Content edits

Editors use `/admin` chat, then **Export JSON** and replace [`content/site.json`](content/site.json) for permanent updates (commit + redeploy).

## Scripts

- `npm run dev` — port 3417
- `npm run build` — Next.js build
- `npm run migrate` — apply SQL migrations (needs `DATABASE_URL`)
- `npm run deploy:cf` — OpenNext build + deploy to Cloudflare Workers
- `npm run preview:cf` — OpenNext build + local Workers preview
- `npm run start` / `npm run lint`
