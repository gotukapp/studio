# GoTuk website

Customer-ready marketing site for [GoTuk](https://gotuk.pt) — Lisbon on-demand tuk-tuk mobility — with PT/EN pages, SEO basics, and an AI Studio so the client can reshape copy without touching code.

## What’s included

- Public site: Home, GoTukers, Guides, About, Contact (PT + EN)
- SEO: metadata, Open Graph, Twitter cards, `sitemap.xml`, `robots.txt`, Organization JSON-LD, hreflang alternates
- `/admin` (and `/studio`) chat editor with email auth (`@gotuk.pt` or `@frotaweb.com`)
- OpenAI when `OPENAI_API_KEY` is set; otherwise mock content edits
- Postgres (or local PGlite) for studio user accounts

## Run locally

```bash
npm install
# ensure DATABASE_URL is unset so local PGlite is used
env -u DATABASE_URL npm run dev
```

Open [http://localhost:3417/pt](http://localhost:3417/pt) for the site, or [http://localhost:3417/admin](http://localhost:3417/admin) for the editor.

Create an account with a `@gotuk.pt` or `@frotaweb.com` email (local register needs no invite).

## Secrets

- `OPENAI_API_KEY` — optional; enables live AI edits
- `SESSION_SECRET` — required on the published app for signed studio sessions (16+ chars)
- `STUDIO_INVITE_CODE` — required on the published app to create new Studio accounts
- `DATABASE_URL` — set automatically on Cursor publish when the app declares Postgres

## Authentication

- Public marketing pages stay open.
- Studio: sign-in/register with `@gotuk.pt` or `@frotaweb.com` + password (min 8 chars).
- Live registration also needs `STUDIO_INVITE_CODE`.
- Login, register, and generate are rate-limited.
- For the Cursor-hosted app, set visibility to **public** so visitors are not forced through Cursor sign-in; Studio still requires an allowed work email.

## Domain (`gotuk.pt`)

Canonical SEO URLs are locked to **https://gotuk.pt** (`lib/site-url.ts`).

Cursor Apps hosting only provides a `*.apps.grok.bot` subdomain. To serve on **gotuk.pt**, deploy this repo to a host with custom domains (e.g. Vercel) and attach DNS there.

## Handing off to the customer

1. Publish/deploy the site.
2. Create `@gotuk.pt` studio accounts for editors.
3. Edit in `/admin`, then **Export JSON** → replace `content/site.json` for permanent updates and redeploy.

## Scripts

- `npm run dev` — port 3417
- `npm run build` — Next build + DB migrate when `DATABASE_URL` is set
- `npm run start`
- `npm run lint`
