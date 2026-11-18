# Spark

Spark is a Lovable-style AI app builder. Describe a small web app in chat, get a live React preview, and refine it with follow-up messages.

## Features

- Landing prompt that opens a builder workspace
- Chat + Sandpack live preview side by side
- File tabs for generated `/App.js` and `/styles.css`
- OpenAI generation when `OPENAI_API_KEY` is set
- Built-in mock templates when no API key is present (todo, weather, portfolio, calculator, and a generic starter)

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3417](http://localhost:3417).

## Optional OpenAI key

```bash
export OPENAI_API_KEY=sk-...
# optional
export OPENAI_MODEL=gpt-4o-mini
npm run dev
```

Without a key, Spark still works using heuristic templates so you can try the full loop offline.

## Scripts

- `npm run dev` — development server on port 3417
- `npm run build` — production build
- `npm run start` — production server on port 3417
- `npm run lint` — ESLint
