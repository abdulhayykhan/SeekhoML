# SeekhoML

Learn core machine learning by seeing it, playing with it, and training it
yourself.

SeekhoML is a visually interactive learning platform for core ML models,
aligned to the DUET BS AI Machine Learning syllabus (Lectures 1–22). Every
model is taught through the same five steps: **Dekho, Khelo, Samjho, Train
Karo, Test Karo** — animated diagrams, sliders and drag-and-drop, live
formulas, step-by-step training with live loss curves, and exam-style tests
with interactive challenges.

## Stack

- **Framework:** Next.js 16 (App Router) + TypeScript + React 19
- **Styling:** Tailwind CSS 4
- **Visuals:** D3.js + Canvas, KaTeX, Framer Motion (from Phase 1 on)
- **ML:** Models written in plain TypeScript and run in the browser — no
  black-box libraries, no backend ML in V1
- **Tests:** Vitest + Testing Library
- **Deployment:** Vercel only (free tier). No custom build config needed.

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
renders), and only then pushed to `main`. One step at a time — no step is
started before the previous one is verified and pushed.
