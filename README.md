# Simula MIR

Simula MIR is a medical-exam trainer by Diego Romani, a physician in Peru. It drills Spanish residency-style clinical cases: a timed block, one-best-answer choices, a written explanation of each option, favorites, spaced flashcards, and a running score (“netas”).

The public demo runs with no API key and no live model. Cases in that mode are original fiction written for this app. They are not items from the Ministerio de Sanidad, the official MIR papers, or the NBME.

![Home screen of the public demo, with the demo notice and the block builder](docs/screenshots/home.png)

![A fictional case after answering, with the correct option and the explanation panel](docs/screenshots/board.png)

## Tech stack

- React 19 and Vite 6
- TypeScript
- Tailwind CSS 4
- Express 5 for the optional private API (`server.ts`, `api/index.ts`)
- D3 for the score chart
- Vercel (`vercel.json`: static `dist/` plus a serverless function for `/api`)

Google Gemini is used only in the private trainer, and only when `GEMINI_API_KEY` is set and demo mode is off.

## Demo mode

Set `VITE_DEMO_MODE=true` at **build** time. Vite inlines it into the browser bundle.

What the demo does:

- Loads eight fictional cases from `data/demoQuestionBank.ts` (one per specialty). Asking for more cases repeats that bank. It does not call the network.
- The tutor, the mnemonic, the differential, and “why is this option wrong” return fixed sample text from `data/demoAiMocks.ts`.
- `serverMirBank.ts` in this repository re-exports the same fictional demo cases, so the server and the trainer APIs compile without a private bank.
- If the API is deployed as well, `DEMO_MODE=true` (or `VITE_DEMO_MODE=true` on the server process) makes every `/api/ai/*` route return those same samples and makes `/api/questions/generate` return the fictional bank. A `GEMINI_API_KEY` on that project is ignored.

This public repository is the demo only. It does not include the private trainer’s case bank.

## Run the demo locally

```bash
npm install
npm run dev:demo
```

Open http://localhost:3000. No API key.

Static build, which is what Vercel runs:

```bash
npm run build:demo
npm run preview:demo
```

`preview:demo` serves the last build. Run `build:demo` first. `npm run build` without the flag builds the private trainer instead.

## Deploy the public demo on Vercel

Use a project that does **not** carry the private Gemini key, or set both flags below so the key cannot be used.

| Setting | Value |
| --- | --- |
| Build command | `npm run build:demo` |
| Output directory | `dist` (already set in `vercel.json`) |
| Install command | `npm install` |

Environment variables, for Production and Preview:

| Name | Value | When it is read |
| --- | --- | --- |
| `VITE_DEMO_MODE` | `true` | Build time. Required. This is what turns the browser bundle into the demo. |
| `DEMO_MODE` | `true` | Runtime, inside `api/index.ts`. Required so the serverless function ignores any API key. |
| `GEMINI_API_KEY` | unset | Do not copy the private key onto the public project. |

`npm run build:demo` is `VITE_DEMO_MODE=true vite build`. Setting `VITE_DEMO_MODE` in the Vercel project and using `npm run build` has the same effect, because Vite reads that variable while it builds.

The existing `vercel.json` still publishes `/api`. With `DEMO_MODE=true`, those routes stay mock-only. `GET /api/health` returns `{ "status": "ok", "demo": true, "ai": "disabled" }`.

## Notes for a public reader

- Progress, favorites, and the daily reminder live in the browser’s `localStorage`. Nothing is sent to an account server.
- `.env.example` lists the variable names only. Do not commit a filled-in `.env`.
- This repository has a single fresh commit and does not include the private trainer’s history or case bank.
