# GoTuk Studio coder (full Grok env)

Agent SDK front door for Lovable-style editing. Studio chat talks to this agent over HTTP; the agent launches a **Cloud Agent VM** on `gotukapp/studio` (git, shell, Node, PRs).

## Run locally

```bash
cd coder
npx @grok/agent-sdk login   # or set CURSOR_API_KEY
npx @grok/agent-sdk dev
```

Playground + HTTP: see the URL printed by `dev` (usually under `/gotuk-coder` or `/coder`).

## Point Studio at it

In the Next/Worker app:

```bash
STUDIO_AGENT_URL=https://<hosted-agent-host>/coder   # no trailing slash beyond slug
STUDIO_AGENT_TOKEN=…                                 # if the agent requires bearer auth
```

Then `/api/generate` opens/continues an Agent SDK session instead of the thin GitHub Contents fallback.

## Deploy

```bash
cd coder
npx @grok/agent-sdk deploy   # after login / service account
```

The serve host needs a Cursor credential so `cursor-cloud-agents` can launch VMs.
