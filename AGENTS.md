<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project

Bilal Minhas's portfolio, aimed at recruiters first and engineers second, for software engineer and AI engineer roles. It's live at https://bilal-minhas.vercel.app and will later move to bilalminhas.com. Read `PLAN.md` for the plan, the phases and the decisions that are still open.

- **Stack:** Next.js 16 (App Router, `cacheComponents`), React 19, TypeScript, CSS Modules, Vitest. Node 22 or later.
- **Content:** everything lives in typed files under `src/content/`. Edit those, not the pages. Projects with `draft: true` are hidden.
- **Gallery:** `/gallery`, a 3D hall built with React Three Fiber from the same content. Design and decisions are in `PLAN.md` §4. Project screens are screenshots in `public/gallery/`, captured by `npm run gallery:shots` (it redacts phone numbers and other people's names; check the images before committing).
- **Ask:** in-browser semantic search with no server. Code is in `src/lib/ask/`, `src/components/Ask.tsx` and `scripts/build-ask.ts`. `npm run ask` embeds the content, runs the evals and writes `public/ask`, `public/models` and `public/ort`. Those folders are gitignored and rebuilt on every build. The build fails if the evals score below the thresholds in `src/lib/ask/evals.ts`. When content changes, add or update eval questions. The `/how-it-works` page imports `public/ask/evals.json`, so run `npm run ask` before typecheck.

## Rules

- Nothing may cost money or be open to abuse: no paid APIs, servers or keys.
- Never show a phone number. A test enforces this.
- Keep the look calm, clean and minimalist, with good contrast in light and dark mode.
- Before pushing, run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Use `NEXT_TELEMETRY_DISABLED=1`. If the network goes through a proxy, `npm run ask` needs `NODE_USE_ENV_PROXY=1`.
- `main` deploys to production on Vercel (team `bilal-and-haffi`, project `bilal-minhas`). Check the deploy after pushing.
- Before building anything large or token-heavy, ask the owner questions to pin down the design first.

## Working with the owner

- Keep messages short.
- For anything the owner has to do, give clear numbered steps with direct links. No ASCII diagrams.
- Never spoil films, TV or sport.
