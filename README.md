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

## Authentication

- Public marketing pages (`/pt`, `/en`, …) stay open.
- `/studio` and `POST /api/generate` require a signed-in Cursor viewer (private or team app visibility).
- Locally, `cursor/identity.dev.ts` simulates a signed-in editor so Studio works on the dev server.

## Handing off to the customer

1. Publish as **private** or **team** so only invited people can open Studio.
2. They sign in with Cursor, open `/studio`, describe changes in chat, preview live.
3. Use **Export JSON** and replace `content/site.json` for permanent updates, then republish.

## Scripts

- `npm run dev` — port 3417
- `npm run build` / `npm run start`
- `npm run lint`
