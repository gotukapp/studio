# GoTuk website

Customer-ready marketing site for [GoTuk](https://gotuk.pt) — Lisbon on-demand tuk-tuk mobility — with PT/EN pages, SEO basics, and an AI Studio so the client can reshape copy without touching code.

## What’s included

- Public site: Home, GoTukers, Guides, About, Contact (PT + EN)
- SEO: metadata, Open Graph, Twitter cards, `sitemap.xml`, `robots.txt`, Organization JSON-LD, hreflang alternates
- `/studio` chat editor with **GoTuk email auth** (`@gotuk.pt` only)
- OpenAI when `OPENAI_API_KEY` is set; otherwise mock content edits
- Postgres (or local PGlite) for studio user accounts

## Run locally

```bash
npm install
# ensure DATABASE_URL is unset so local PGlite is used
env -u DATABASE_URL npm run dev
```

Open [http://localhost:3417/pt](http://localhost:3417/pt) for the site, or [http://localhost:3417/studio](http://localhost:3417/studio) for the editor.

Create an account with any `@gotuk.pt` email (e.g. `editor@gotuk.pt`).

## Secrets

- `OPENAI_API_KEY` — optional; enables live AI edits
- `SESSION_SECRET` — required in production for signed studio sessions (16+ chars)
- `DATABASE_URL` — set automatically on Cursor publish when the app declares Postgres

## Authentication

- Public marketing pages stay open.
- Studio: register/sign-in with email ending in `@gotuk.pt` + password (min 8 chars).
- Generate API requires a valid studio session and is rate-limited per user.
- For the Cursor-hosted app, set visibility to **public** so visitors are not forced through Cursor sign-in; Studio still requires a GoTuk account.

## Domain (`gotuk.pt`)

Canonical SEO URLs are locked to **https://gotuk.pt** (`lib/site-url.ts`).

Cursor Apps hosting only provides a `*.apps.grok.bot` subdomain. To serve on **gotuk.pt**, deploy this repo to a host with custom domains (e.g. Vercel) and attach DNS there.

## Handing off to the customer

1. Publish/deploy the site.
2. Create `@gotuk.pt` studio accounts for editors.
3. Edit in `/studio`, then **Export JSON** → replace `content/site.json` for permanent updates and redeploy.

## Scripts

- `npm run dev` — port 3417
- `npm run build` — Next build + DB migrate when `DATABASE_URL` is set
- `npm run start`
- `npm run lint`
