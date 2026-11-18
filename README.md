# GoTuk website

Customer-ready marketing site for [GoTuk](https://gotuk.pt) — Lisbon on-demand tuk-tuk mobility — with PT/EN pages, SEO basics, and an AI Studio so the client can reshape copy without touching code.

## What’s included

- Public site: Home, GoTukers, Guides, About, Contact (PT + EN)
- SEO: metadata, Open Graph, Twitter cards, `sitemap.xml`, `robots.txt`, Organization JSON-LD, hreflang alternates
- `/studio` chat editor that updates site content (saved in the browser; Export JSON to keep changes)
- OpenAI when `OPENAI_API_KEY` is set; otherwise mock content edits

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3417/pt](http://localhost:3417/pt) for the site, or [http://localhost:3417/studio](http://localhost:3417/studio) for the editor.

## Optional OpenAI

```bash
export OPENAI_API_KEY=sk-...
npm run dev
```

## Domain (`gotuk.pt`)

Canonical SEO URLs are locked to **https://gotuk.pt** (`lib/site-url.ts`).

Cursor Apps hosting only provides a `*.apps.grok.bot` subdomain — it cannot attach your DNS. To serve the site on **gotuk.pt**:

1. Deploy this repo to a host that supports custom domains (recommended: [Vercel](https://vercel.com) for Next.js).
2. In the host dashboard, add domain `gotuk.pt` (and `www.gotuk.pt` if needed).
3. At your DNS provider, create the records the host shows (usually a CNAME for `www` and either A/ALIAS or CNAME for apex).
4. Set the host secret `OPENAI_API_KEY` for Studio AI edits.
5. Keep Studio behind auth on that host (Cursor identity only works on Cursor-hosted private/team apps — for Vercel you’ll want a separate auth approach, or keep Studio on the Cursor app and the public site on `gotuk.pt`).

## Authentication

- Public marketing pages (`/pt`, `/en`, …) stay open.
- On the **Cursor-hosted** app: `/studio` and `POST /api/generate` require a signed-in Cursor viewer (private or team visibility).
- Locally, `cursor/identity.dev.ts` simulates a signed-in editor so Studio works on the dev server.

## Handing off to the customer

1. Public site on **gotuk.pt** via your host + DNS.
2. Editors use `/studio` (Cursor private/team app, or auth on your host).
3. Use **Export JSON** and replace `content/site.json` for permanent updates, then redeploy.

## Scripts

- `npm run dev` — port 3417
- `npm run build` / `npm run start`
- `npm run lint`
