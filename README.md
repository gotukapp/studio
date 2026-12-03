# GoTuk website

Marketing site for [GoTuk](https://gotuk.pt) — Lisbon on-demand tuk-tuk mobility — with PT/EN pages, SEO, and an `/admin` Studio so editors can reshape copy.

## What’s included

- Public site: Home, GoTukers, Guides, About, Contact (PT + EN)
- SEO: metadata, Open Graph, Twitter cards, `sitemap.xml`, `robots.txt`, JSON-LD, hreflang
- `/admin` editor with email auth (`@gotuk.pt` or `@frotaweb.com`) + verification email
- **Preferred coding backend:** [`coder/`](coder/) Agent SDK agent + Cloud Agents (full Grok VM: git/shell/Node/PRs on `gotukapp/studio`) via `STUDIO_AGENT_URL`
- Fallbacks when the agent URL is unset: OpenAI/`mock` JSON editor, or GitHub Contents pull/edit/push of `content/site.json`
- **Cloudflare D1** for Studio accounts + agent session tokens (local SQLite with `npm run dev`)
- Studio chat **image attachments** (local `.data/uploads` or Cloudflare R2 `gotuk-media`)
- Cloudflare Workers deploy via OpenNext (`npm run deploy:cf`) — Workers stay the auth/UI edge; heavy coding runs in the Grok env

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
npx wrangler secret put OPENAI_API_KEY   # optional
npx wrangler secret put GITHUB_TOKEN     # optional — Studio repo push
# optional vars: GITHUB_REPO=gotukapp/studio, GITHUB_EDIT_BRANCH=studio/edits
```

Studio also applies schema with `CREATE TABLE IF NOT EXISTS` on first D1 use (so new tables like `password_reset_tokens` appear without a manual migrate). Prefer `npm run migrate:remote` in CI/deploy so Wrangler’s migration history stays in sync.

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

## Architecture (Lovable-like)

```
Studio UI (/admin)  →  Worker /api/generate  →  coder Agent SDK (HTTP)
                                              →  Cloud Agent VM on gotukapp/studio
                                                 (clone, edit, run, push, PR)
```

1. `cd coder && npx @grok/agent-sdk login && npx @grok/agent-sdk dev` (or deploy)
2. Set `STUDIO_AGENT_URL` (and optional `STUDIO_AGENT_TOKEN`) on the Worker
3. Chat in `/admin` — replies come from the coder; repo work runs in a full Cloud Agent env

Thin GitHub Contents / OpenAI JSON paths remain as fallbacks only.

## Scripts

- `npm run dev` — port 3417
- `npm run build` — Next.js build
- `npm run migrate:local` / `migrate:remote` — D1 migrations
- `npm run deploy:cf` — OpenNext build + Cloudflare Workers deploy
- `npm run preview:cf` — local Workers preview
- `npm run start` / `npm run lint`
