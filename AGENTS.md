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

Bilal Minhas's portfolio, aimed at recruiters first (a 60-second skim) and engineers second, for **full-stack and mobile Software Engineer** roles, positioned as an engineer who builds with agentic development. The owner's CV (Google Doc "BilalMinhasCV") is the source of truth for role, experience, skills and numbers: the site must not claim more than it does. Live at https://www.bilalminhas.com (also https://bilal-minhas.vercel.app). `PLAN.md` holds the plan, the phases, past decisions (§4 gallery, §10 handover), the deferred ideas and answered questions (§7, §8) and the prioritised next steps (§11). Read it before starting new work, and update it when a decision changes.

### Stack

Next.js 16 (App Router, `cacheComponents`, every page prerendered), React 19, TypeScript, CSS Modules, Vitest, Playwright (`test:ui`), Lighthouse CI (`lighthouse`), React Three Fiber + drei + three.js (gallery only), transformers.js (Ask). Node 22 or later. GitHub Actions CI (`.github/workflows/`) runs lint, `npm run ask`, typecheck, tests, build, `test:ui`, and `lighthouse` on every push.

### Map

| Path | What it is |
|---|---|
| `src/content/` | **All site content**, typed: `profile.ts` (name, role, headline, intro, about, email, links, `cv`), `projects.ts` (`draft: true` hides one), `experience.ts` (newest first), `skills.ts`, `types.ts`. Edit these, not the pages |
| `src/app/page.tsx` | Home: hero, Ask, projects, experience (grouped by company), skills, about, contact |
| `next.config.ts` | Redirects: `/cv` to the CV Google Doc's PDF export, and `bilal-minhas.vercel.app` to www.bilalminhas.com |
| `src/app/projects/[slug]/` | Case-study page per project |
| `src/app/how-it-works/` | How Ask works, with the latest eval scores |
| `src/app/gallery/` | The 3D gallery route |
| `src/app/layout.tsx`, `globals.css` | Header, footer, fonts (Inter, Newsreader) and the colour tokens |
| `src/app/opengraph-image.tsx`, `sitemap.ts`, `robots.ts` | Link preview image and SEO |
| `src/lib/bin-day-stats.ts` | Reads Bin Day's live council and reminder counts from `binday.org/api/stats`, refreshed hourly, for the home card and its link preview image. Falls back to `BIN_DAY_COUNCILS` in `projects.ts`, without a reminder count |
| `src/app/linkedin/` | The home page again at `/linkedin`, for LinkedIn posts. Web Analytics counts visits by path (UTM tags need a paid plan) |
| `src/components/Ask.tsx` | The Ask box, used on the home page and in the gallery (`action` prop adds "Show me") |
| `src/lib/ask/` | Ask: `docs.ts` splits content into passages, `rank.ts` ranks them (vectors are centred on the mean passage vector, stored in the index), `embed.worker.ts` runs the model, `evals.ts` holds eval questions and thresholds |
| `src/lib/gallery/` | Gallery logic with no 3D code: `exhibits.ts` lays out rooms, exhibits and camera paths from content, `decor.ts` places skylights, windows, plants and walking people, `look.ts` has stepping closer, `support.ts` decides whether the device can run it |
| `src/components/gallery/` | `Gallery.tsx` (tabs, caption, tour, hover label, fallback), `Scene.tsx` (R3F scene, camera), `Decor.tsx` (skylights, windows, plants, people), `textures.ts` (plaques, number walls, signs and floor drawn on canvases) |
| `scripts/build-ask.ts` | `npm run ask` |
| `scripts/gallery-shots.mjs` | `npm run gallery:shots` |
| `scripts/check-ui.mjs` | `npm run test:ui` (Playwright checks across viewports, themes, deep-links, `inert` a11y) |
| `public/gallery/` | Committed project screenshots for the gallery |
| `tests/` | `content.test.ts`, `ask.test.ts`, `gallery.test.ts` |

### Ask (in-browser AI)

Semantic search with no server. `npm run ask` embeds every content passage with a small open model, runs the evals and writes `public/ask`, `public/models` and `public/ort`. Those folders are gitignored and rebuilt on every build (`npm run build` runs `ask` first). The build fails if the evals score below the thresholds in `src/lib/ask/evals.ts`; currently 93% right answer first and 98% in the top 3, gated at 90% and 94% (`ASK_DEBUG=1 npm run ask` lists the questions whose first answer is wrong). When content changes, add or update eval questions, as passage ids come from the content. `/how-it-works` imports `public/ask/evals.json`, so run `npm run ask` before `npm run typecheck`.

### Gallery (3D)

`/gallery` (v2) is three light rooms built from the same content: a **lobby** with the owner's name and the AI kiosk, a **Work room** (left) with a number wall, tech marks and a plinth with a generic animated object per product worked on, and a **Projects room** (right) with a large framed screenshot per project at eye level (links to the case study and the live site). Professional work comes before projects everywhere: the tour goes lobby → Work → Projects → kiosk. Deep links (`?exhibit=<slug|id|tab>`) open straight onto that exhibit (`exhibitIndexForQuery`) and keep the URL synced via `history.replaceState`; background chrome is marked `inert` while the gallery is open. The overlay is kept slim so the 3D view has the screen: **room tabs** at the top (Lobby · Work · Projects · Ask, from `TABS`/`stopsIn`/`placeIn` in `exhibits.ts`) and one **caption** at the bottom (title, one line, links, **More** for the full text, prev/next with "1 of 4"; at a room's end the arrow names the next room). There are no in-scene plaques: the words are on the caption. There is no autoplay tour (the owner tried it and removed it). Exhibits hang down one wall and back along the other (`wallSlot`). Within a room the camera **slides** (0.55 to 1.3 s) and ends square-on, framed to fill the space between the tabs and the caption (`VIEW` in `Scene.tsx`; Gallery measures the overlay and passes `inset`). Changing room, and reduced motion, is a quick **fade-cut** (`transitionBetween`). Keep moves calm: the owner found long camera walks uncomfortable. Number-wall figures, tools and objects come from `stack`, `figures` and `symbol` in `experience.ts`; a test checks each figure and tool appears in that role's points, so the gallery never claims more than the CV. There is **no free movement or drag-to-look** (the owner tried it and removed it). The rooms are large (13 m wide, 6 m high) with skylights, windows, potted plants and a few slow, faceless walking figures, laid out in `src/lib/gallery/decor.ts` and drawn in `Decor.tsx`; only walkers in the active room animate (on a shared throttled timer), tests keep people and plants clear of every camera slide, exhibit and doorway, and the figures stand still with reduced motion. Click an exhibit to go to it; click the one you are at to interact (projects and work step closer, work objects put on a short show, the kiosk opens Ask), and click a doorway to enter that room or go back to the lobby. With a mouse, a **hover label** by the pointer says what a click does. Arrow keys and swipe step through the whole tour. Canvas textures are drawn at `TEXTURE_SCALE` (2×) for sharp text and disposed on cleanup. Ask results have a "Show me" button that goes to the exhibit (`exhibitIndexForDoc`). `Scene` loads through `next/dynamic` with `ssr: false`, so three.js never reaches the regular pages. Without WebGL the visitor gets a link to the regular site; on reduced-motion or low-end devices they get a notice with "Try anyway". Everything is generated in code except the screenshots. Re-run `npm run gallery:shots` when a project's look changes. It needs the project hosts on the network allowlist, and it redacts phone numbers and uses TwoWay's demo trip (made-up travellers), but **look at every image before committing**.

### Look

Crisp and minimalist. Light mode: white `#ffffff` with navy ink `#0d1b3e` and a navy accent `#1a3470`. Dark mode: navy `#0b1733` with white text and white primary buttons. Tokens are at the top of `src/app/globals.css` (`--bg`, `--surface`, `--ink`, `--muted`, `--line`, `--accent`, `--accent-soft`, `--on-accent`); use them, not raw colours. The gallery is always light, with its own tokens in `Gallery.module.css` and `COLORS` in `textures.ts`. Serif (Newsreader) for headings, Inter for text.

### Voice

Modest, friendly and professional. Let the facts speak; no boasting or hype, which isn't the owner's personality. Avoid lines that read as rushed. Plain British English, short sentences.

## Rules

- Nothing may cost money or be open to abuse: no paid APIs, servers or keys.
- Never show a phone number, in text or in screenshots. A test checks the content.
- Professional work (Novuna, Wren) is words only: no screenshots, diagrams or code.
- Don't name private people (e.g. the owner's partner) anywhere on the site or in the repo.
- Keep it crisp and minimalist, with good contrast in light and dark mode. Check narrow phones (360 px) for horizontal overflow.
- Before pushing, run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Use `NEXT_TELEMETRY_DISABLED=1`. If the network goes through a proxy, `npm run ask` needs `NODE_USE_ENV_PROXY=1`.
- Show visual changes with screenshots (light and dark). Headless Chromium can render the gallery with `--enable-unsafe-swiftshader --use-angle=swiftshader`.
- `main` deploys to production on Vercel (team `bilal-and-haffi`, project `bilal-minhas`); other branches get preview deploys. Check the deploy after pushing.
- Vercel's Hobby plan allows 100 deployments a day, shared by every project on the `bilal-and-haffi` team, and every push to a branch uses one. Once they are used up, nothing reaches production for up to 24 hours, so batch commits before pushing. `docs/*` and `dependabot/*` branches skip previews (`vercel.json`): rely on CI for them, and use another branch name for anything that needs a preview.
- Before building anything large or token-heavy, ask the owner questions to pin down the design first, with a recommendation for each.
- Record new decisions and leftover tasks in `PLAN.md`.

## Working with the owner

Applies to any agent (Claude Code, Antigravity, others). The owner works from a phone.

- **Questions:** multiple choice, up to 4 per round, more rounds if needed. "Grill me" always means grill, even on a plain question: answer it first, then ask.
- **Make vs discuss:** "make / change X" means build it and ship it. If we're only discussing an idea, show mockups before building.
- **Vague feedback** ("I don't like this screen"): screenshot the current screen first, then ask with options.
- **Parallel sessions** may touch the same files: before merging, pull `main`, resolve conflicts and rerun the checks without asking.
- **New chat** for each unrelated feature or when context is large: save a handoff prompt in `docs/` and give it in one line.
- **Finished work** ends with: the live or preview link, one phone-sized screenshot of what changed (if visual), 1-3 bullets on what changed from the user's view, 1-2 follow-up ideas, and the rough session cost if the tool can tell.
- Short answers, no em dashes, no ASCII diagrams. Never spoil films, TV or sport. Setup steps for the owner: numbered, a direct link for every step, only the ones an agent can't do.
