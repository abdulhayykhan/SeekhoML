# Contributing

## Workflow

SeekhoML work is test-driven and step-by-step, to professional industrial
standards:

1. Write the step, with tests first where code changes.
2. Verify the step yourself: `npm test`, `npm run typecheck`,
   `npm run lint`, `npm run build`, and check the affected pages render.
   All four commands must pass.
3. Push to `main`.
4. Start the next step only after the previous one is verified and pushed.

At the end of a phase, verify the whole phase before the next phase
starts: run the same four checks, re-check every lab step on desktop and
phone width, re-check saved progress after a refresh, and re-check that
every challenge is passable.

## SonarCloud quality gate

SonarCloud analyses every push to `main`. The quality gate must pass:
duplication on new code at 3 percent or less, and reliability rating A
on new code. Check the SonarCloud result after every push to `main`,
the same way the Vercel deployment is checked, and fix a failing gate
before starting the next step.

Test files are excluded from duplication (copy-paste) detection in
`.sonarcloud.properties`, because lab tests repeat the same arrange,
act, assert shape by design and shared setup already lives in
`src/test/lab-test-helpers.ts`. That exclusion covers duplication
only: test files are still analysed for reliability and every other
rule, and no production file is excluded from duplication detection.
`sonar-project.properties` carries the same exclusion for a future
CI-based scanner run.

## Banned checks

These are never acceptable as verification:

- Saying a step works without running the checks.
- Running only the tests and skipping typecheck, lint, or build.
- Checking only on desktop when the step touches layout or touch.
- Pushing docs in a later commit to catch up with a code change. README
  and docs are updated in the same commit as any user facing change.

## How to run the checks

```bash
npm install
npm run dev        # start the dev server, open http://localhost:3000
npm test           # Vitest suite, run once
node e2e/smoke.mjs # Browser smoke test, needs a production build and Chromium (CHROME_PATH)
npm run typecheck  # tsc --noEmit
npm run lint       # ESLint
npm run build      # production build, must pass before push
npm run start      # run the production build locally
```

## Project rules

- Never use an em dash anywhere in the project, in code, comments, docs,
  or reports. Use a comma, a period, or a plain hyphen instead.
- Never mention the university course alignment in the project.
- Design theme is neubrutalism with a realistic glassmorphism effect and
  animations. Keep the locked step accents: Dekho teal `#2dd4bf`, Khelo
  indigo `#818cf8`, Samjho violet `#a78bfa`, Train amber `#fbbf24`, Test
  green `#4ade80`.
- The home page is SaaS style: hero, how it works, features, model map,
  why SeekhoML is different, free note, FAQ, footer.
- Work autonomously: verify each step, then push, then move to the next
  step. Ask only when something is a blocker, a major decision, or a
  change to scope, stack, or cost.
- Update README and docs in the same commit as any user facing change,
  never leave docs behind a code change.

## Adding a model

Use Linear Regression as the template. See "How to add a model" in the
README: model module, content file, spec sheet (written before the lab
UI), then the lab component wired into `src/app/models/[slug]/page.tsx`.
Every number in the spec must match the content file and the model
module; the cross-check in `src/lib/specs/model-spec.ts` enforces this.

## Before you push

- All four checks pass: `npm test`, `npm run typecheck`, `npm run lint`,
  `npm run build`.
- No em dash character in repo source or docs (excluding `node_modules`
  and `.next`).
- Every factual claim in README and docs was checked against the repo:
  test count from `npm test`, routes from `npm run build`, files that
  actually exist, live URLs that return HTTP 200.
