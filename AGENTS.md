<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes, APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev`, verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## SeekhoML project rules

- Never use an em dash anywhere in the project, in the webapp,
  documentation, or reports. Use a comma, a period, or a plain hyphen
  instead.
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
- Work test-driven, to professional industrial standards. After every
  step, `npm test`, `npm run typecheck`, `npm run lint`, and
  `npm run build` must all pass before pushing. At the end of a phase,
  verify the whole phase before the next phase starts.
- Update README and docs in the same commit as any user facing change,
  never leave docs behind a code change. See `docs/architecture.md` and
  `docs/contributing.md`.
