# SeekhoML

Learn core machine learning by seeing it, playing with it, and training it
yourself.

SeekhoML is a visually interactive learning platform for core ML models.
Every model is taught through the same five steps: **Dekho, Khelo, Samjho, Train
Karo, Test Karo**, animated diagrams, sliders and drag-and-drop, live
formulas, step-by-step training with live loss curves, and exam-style tests
with interactive challenges.

## Stack

- **Framework:** Next.js 16 (App Router) + TypeScript + React 19
- **Styling:** Tailwind CSS 4
- **Visuals:** D3.js + Canvas, KaTeX, Framer Motion (from Phase 1 on)
- **ML:** Models written in plain TypeScript and run in the browser, no
  black-box libraries, no backend ML in V1
- **Tests:** Vitest + Testing Library
- **Deployment:** Vercel only (free tier). No custom build config needed.

## Model interface and content format

Every model is a pure TypeScript module that implements the same interface
in `src/lib/models/types.ts`: `createInitialState()`, `trainStep()`,
`predict()`, and `loss()`. `trainStep()` returns a new state and never
mutates the state it was given, and `loss()` is computed from the same
predictions `predict()` returns.

Every model has one content file in `content/models/<id>.json` with the same
shape, defined in `src/lib/content/model-content.ts`: Dekho stages, Khelo
controls, Samjho sentences, a formula template with live value keys, train
settings with gradient descent update rules, quiz questions, and challenge
rules with a named check function. Use `parseModelContent()` to load a
content file; it throws a clear error listing every problem when a file
does not match the format. Linear Regression is the reference model
(`src/lib/models/linear.ts`, `content/models/linear.json`).

## Spec sheets

Every model has one spec sheet in `content/specs/<id>.md`, written from
`content/specs/TEMPLATE.md`: Overview, Dekho stages, Khelo controls,
Formula, Train controls, Quiz topics, and Challenges. Every section is
required, and every number in a spec must match the model content file
and the model module. The parser and cross-check live in
`src/lib/specs/model-spec.ts`; Linear Regression (`content/specs/linear.md`)
is the completed reference spec.

## How to run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Script            | What it does                              |
| ----------------- | ----------------------------------------- |
| `npm run dev`     | Start the development server              |
| `npm run build`   | Production build (must pass before push)  |
| `npm run start`   | Run the production build locally          |
| `npm run lint`    | ESLint                                    |
| `npm run typecheck` | `tsc --noEmit`                          |
| `npm run test`    | Run the Vitest suite once                 |
| `npm run test:watch` | Run Vitest in watch mode               |

## Deploy on Vercel

1. In Vercel, choose **Add New → Project → Import Git Repository**.
2. Select `abdulhayykhan/SeekhoML`.
3. Keep the defaults (Framework: Next.js, Build Command: `next build`) and
   click **Deploy**. Every push to `main` auto-deploys.

## Workflow

Test-driven and step-by-step: every step is written, then verified
(`npm run build`, `npx tsc --noEmit`, `npm run lint`, `npm test`, page
renders), and only then pushed to `main`. One step at a time, no step is
started before the previous one is verified and pushed.
