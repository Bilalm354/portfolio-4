# Site and 3D Gallery Upgrade Plan

Hand-off prompt for the next chat:

> `Implement PR 1 of docs/site-and-gallery-upgrade-plan.md (then stack PR 2 and PR 3 after each passes checks and visual review), following AGENTS.md and PLAN.md.`

---

## 1. Locked decisions and guardrails

Agreed with the owner on 23 December 2026 after reviewing the live site (`https://www.bilalminhas.com`), the 3D gallery (`/gallery`), and the codebase across desktop (`1280×800`) and mobile (`375×812`).

- **Audience and voice:** Recruiters (60-second skim) first, engineers second. Modest, friendly, plain British English. Short sentences. Every number and tool claim must match the CV (`src/content/`).
- **Running cost and privacy:** £0 running cost, no paid APIs or servers, no phone numbers (in text or screenshots), no private people named anywhere in the repo.
- **Professional work:** Novuna and Wren stay words only (no real screenshots, UI copies, diagrams, or code).
- **Regular site links:** External links stay normal navigation (do not add `target="_blank"` on the main site).
- **3D gallery constraints:** Always light, generated in code (except project screenshots), click-to-travel only. No free-walk, no drag-to-look, no autoplay tour, no unlabelled dots, no night hall.
- **Delivery:** Three stacked PRs. Branch PR 2 from PR 1, and PR 3 from PR 2. Pull `main` and resolve any conflicts cleanly before merging each PR, and inspect light/dark screenshots (and SwiftShader gallery screenshots) before marking each PR ready.
- **Rules reminder:** Check `AGENTS.md` before writing code, read `node_modules/next/dist/docs/` if touching Next.js APIs, avoid em dashes in UI copy and docs, and avoid ASCII diagrams.

---

## 2. PR 1: Main site, active screenshots and Ask

- **Branch:** `feat/main-site-hero-screenshots-ask` (from `main`)
- **Goal:** Get CTAs above the fold on desktop, keep `Gallery` visible on phones, show active product screenshots, balance About and Experience, and sharpen Ask UX and ranking.

### Hero and above-the-fold
Files: `src/content/profile.ts`, `src/app/page.tsx`, `src/app/home.module.css`

- Shorten `profile.headline` to about 10 words with no full stop and a modest tone, removing the stack list already repeated in `profile.intro`. Suggested wording: `"I build reliable web and mobile apps with coding agents"`.
- Tighten `.hero` `padding-block` (for example `clamp(2.25rem, 6vw, 4rem) clamp(2rem, 5vw, 3rem)`) and `.headline` font size (`clamp(2rem, 5vw, 3.1rem)`) so the eyebrow, headline, intro, key-numbers strip, all four CTA buttons (`Get in touch`, `CV`, `GitHub`, `LinkedIn`), and the 3D gallery link fit completely inside a `1280×800` viewport without scrolling.
- Add a subtle key-numbers strip inside the hero using CV-verified facts only:
  - `6 years` production web and mobile
  - `550,000` registered app users
  - `£1.7B+` annual lending division
- Keep styling quiet using theme tokens (`--surface`, `--line`, `--ink`, `--muted`) so light and dark mode both stay minimalist and high-contrast.

### Mobile nav and Experience stack tags
Files: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/app/home.module.css`

- Rename `"Experience"` in `.nav-links` to `"Work"` so the top nav reads `Work · Projects · Contact · Gallery`, matching the 3D gallery tabs and saving about 35 px horizontally.
- Remove `.nav-gallery { display: none; }` below `24.5rem` so `Gallery` remains visible on phones (`360px` and `320px`).
- Tune `@media (max-width: 24.5rem)` and add a tighter `@media (max-width: 22rem)` rule so the brand name, all four nav links, and `ThemeToggle` fit on one line with zero horizontal overflow at `320px`.
- Render each role's existing CV-verified `role.stack` array beneath its bullets in `#experience`, reusing `.tags` with compact spacing.

### Project screenshots and card alignment
Files: `scripts/gallery-shots.mjs`, `public/gallery/*.webp`, `src/app/home.module.css`

- Update `scripts/gallery-shots.mjs` to use `playwright-core` with `chromeCandidates` (matching `scripts/check-ui.mjs`) instead of global `require("playwright")`.
- Recapture active product states at `2560×1600` WebP (`deviceScaleFactor: 2`), keeping `redactPhoneNumbers()` and replacing the second TwoWay traveller's name with `"Sam"`:
  - `post-game-clarity`: click `"Or try it with sample football matches"` and wait for the match dashboard charts and heat map to render.
  - `twoway`: after filling traveller 2 as `"Sam"`, trigger a search (or scroll to results) and wait for ranked city cards with combined flight and hotel prices.
  - `bin-day`: check a public supported UK council postcode with zero personal details, email, or phone entered, so the capture shows a live council schedule result instead of an empty signup form. Keep `redactPhoneNumbers()` active.
  - `kart-racer-3`: keep the existing vibrant screenshot (or verify crispness if recaptured).
- **Mandatory check:** Open and visually inspect every `.webp` file before committing to confirm zero phone numbers, zero private names, and crisp framing.
- Align home project card footers in `.projectGrid` / `.projectCard` (flex column or grid rows with `margin-top: auto` on `.tags`) so tech-stack chips line up across rows (for example `PostGameClarity` and `TwoWay`). Keep home project cards clicking cleanly to `/projects/[slug]` with no extra Live/Source buttons on home cards.

### About balance, skill pills and entrance speed
Files: `src/app/page.tsx`, `src/app/home.module.css`, `src/app/globals.css`, `src/content/skills.ts`

- Turn `#about` into a balanced two-column layout on desktop (`>= 48rem`): bio prose on the left, styled Education and certifications card/block on the right. Stack to one column on mobile.
- Shorten wrapping skill pills in `src/content/skills.ts` so pills stay single-line on `360px` phones:
  - Split `"AWS (CDK, EventBridge, Lambda, SQS, S3)"` into `"AWS (CDK, Lambda, S3)"` and `"EventBridge & SQS"`.
  - Shorten `"AGENTS.md and CLAUDE.md project instructions"` to `"AGENTS.md / CLAUDE.md"`.
  - Shorten `"Markdown plans and hand-off prompts"` to `"Agent plans & hand-offs"`.
- Re-check `src/lib/jsonld.ts` (`knowsAbout`) and Ask evals after updating `skills.ts` and `profile.ts`.
- Speed up `.fade-in` in `src/app/globals.css` from `0.8s` to `0.25s`.

### Ask UX and ranking
Files: `src/components/Ask.tsx`, `src/components/Ask.module.css`, `src/lib/ask/docs.ts`, `src/lib/ask/rank.ts`, `src/lib/ask/evals.ts`, `tests/ask.test.ts`

- When `query` is cleared to empty in `Ask.tsx` (`!next.trim()`), reset `asked`, `hits`, and `status` back to idle so stale results disappear. Add a subtle `Clear` button or link beside the status line whenever results are shown.
- Shorten the input placeholder in `Ask.tsx` to `"Ask about skills, work, projects…"` (or `"Ask about React Native, AWS, projects…"`) so it does not clip on `360px` phones or inside the gallery Ask panel.
- Fix suggestion-chip ranking so clicking any of the three chips (`"Has he built React Native apps?"`, `"Does he use AI coding agents?"`, `"How does he test his code?"`) returns specific Experience, Skills, or About-workflow passages as hit #1 rather than repeating `about-intro` (the hero bio directly above Ask).
- Update eval expectations if passage ids change, run `ASK_DEBUG=1 npm run ask` to confirm hit@1 >= 90% and hit@3 >= 94% (aim to keep 97% / 100%), and add a test or eval check ensuring none of the suggestion chips rank `about-intro` first.

### Verification for PR 1
File: `scripts/check-ui.mjs`

- Update the nav order assertion from `["Experience", "Projects", "Contact", "Gallery"]` to `["Work", "Projects", "Contact", "Gallery"]`.
- Add Playwright checks for:
  - `.nav-gallery` visible at `360×780` and `320×667` with zero horizontal overflow.
  - All four hero CTA buttons visible inside the initial `1280×800` viewport.
  - Clearing the Ask input collapses visible results back to idle.
- Run:
  - `npm run lint`
  - `ASK_DEBUG=1 npm run ask`
  - `npm run typecheck`
  - `npm test`
  - `NEXT_TELEMETRY_DISABLED=1 npm run build:next`
  - `NEXT_TELEMETRY_DISABLED=1 npm run test:ui`
  - `NEXT_TELEMETRY_DISABLED=1 npm run lighthouse`
- Inspect light and dark screenshots of `/` at `1280×800` and `360×780` before merging.

---

## 3. PR 2: `/how-it-works` responsive diagram and agent workflow

- **Branch:** `feat/how-it-works-diagram-and-agent-workflow` (stacked on PR 1)
- **Goal:** Fix the clipped ASCII diagram and narrow-screen tables on `/how-it-works`, and deliver the deferred "How I build" section (`PLAN.md` §11 item 4).

### Responsive pipeline diagram and mobile tables
Files: `src/app/how-it-works/page.tsx`, `src/app/how-it-works/how.module.css`

- Replace the `<pre className={styles.diagram}>` ASCII diagram with a semantic HTML/CSS (or responsive SVG) two-column pipeline diagram (`Build time (GitHub Actions / Vercel)` and `In your browser`).
- Show the two columns side by side on desktop and stack them into a single vertical flow below `42rem` with zero horizontal clipping or overflow.
- Style the diagram strictly with global theme tokens (`--surface`, `--line`, `--accent`, `--accent-soft`, `--ink`, `--muted`) so light and dark mode both maintain clear contrast.
- Improve mobile table wrapping in `how.module.css`: add an `overflow-x: auto` wrapper or balanced column widths, and keep short metric headers such as `Download` and `In top 3` on a single line (`white-space: nowrap`) so `360px` screens stay readable.

### "How I build with agents" section
Files: `src/app/how-it-works/page.tsx`, `src/app/page.tsx`

- Add a dedicated section (`id="how-i-build"`) in a modest, factual voice covering:
  - Written plans and guardrails (`PLAN.md`, `AGENTS.md`) keeping scope, £0 cost, privacy, and CV accuracy explicit.
  - Small stacked PRs and hand-off prompts (`docs/`) for clean review and fresh context windows.
  - CI as the safety net (`.github/workflows/ci.yml`): ESLint, TypeScript, Vitest unit/content/geometry tests, Ask retrieval evals with fail thresholds, Playwright responsive/a11y checks, and Lighthouse CI.
  - Human decisions: architecture choices, visual review of screenshots and 3D rooms, and PR approval stay with the engineer.
- Link directly to `PLAN.md`, `AGENTS.md`, and `.github/workflows/ci.yml` on GitHub as verifiable proof.
- Add a subtle inline link from the About section's `"How I work with coding agents"` paragraph on `/` to `/how-it-works#how-i-build`.

### Verification for PR 2
- Run:
  - `npm run lint`
  - `npm run ask`
  - `npm run typecheck`
  - `npm test`
  - `NEXT_TELEMETRY_DISABLED=1 npm run build:next`
  - `NEXT_TELEMETRY_DISABLED=1 npm run test:ui`
  - `NEXT_TELEMETRY_DISABLED=1 npm run lighthouse`
- Inspect light and dark screenshots of `/how-it-works` at `1280×800` and `360×780`.

---

## 4. PR 3: 3D gallery bug fixes, architectural craft and mobile UX

- **Branch:** `feat/gallery-fixes-craft-and-mobile-ux` (stacked on PR 2)
- **Goal:** Fix all interaction/framing/overlap bugs, add quiet museum craft generated in code, and make the gallery comfortable and discoverable on phones.

### Core bug fixes
Files: `src/components/gallery/Scene.tsx`, `src/components/gallery/Gallery.tsx`, `src/components/gallery/Gallery.module.css`, `src/lib/gallery/exhibits.ts`, `src/lib/gallery/decor.ts`, `src/components/gallery/textures.ts`, `tests/gallery.test.ts`

1. **Block cross-room raycasting (`Scene.tsx`):** Pass `active={exhibit.room === exhibits[index].room}` to `ProjectFrame`, `WorkExhibit`, and `Kiosk` so click and hover handlers only attach in the active room. Also add `onPointerOver={(e) => e.stopPropagation()}` and `onClick={(e) => e.stopPropagation()}` on opaque wall meshes in `Wall` (leaving open `Doorway` meshes interactive) so pointer rays cannot pass through shared walls.
2. **Fix Lobby pop-in (`Scene.tsx`):** Move `<Signs>`, `<WorkExhibit>`, `<Kiosk>`, and `<ContactShadows>` outside the `<Suspense>` that wraps `<ProjectFrame>`. Wrap each `<ProjectFrame>` individually in `<Suspense fallback={<ProjectFramePlaceholder ... />}>` (a clean framed mat card) so the Lobby name sign, doorway labels, and AI kiosk render immediately without waiting for all four WebP downloads.
3. **Fix plinth overhangs (`Scene.tsx`):** Widen the plinth footprint (for example `1.45 × 1.0 × 1.25`). Centre and scale `Kitchen` (shift local centroid and scale around `0.82`) and scale `Queue` (around `0.85`) so no part overhangs the plinth even through a full 360-degree click rotation.
4. **Widen Work spacing and balance chips (`exhibits.ts`, `textures.ts`, `Scene.tsx`):** Increase `WORK_SPACING` from `6` to `9.5` so Work 1 stops bleeding into Work 2's framing. Grow the Work number-wall plane (`[4.2, 2.1]` at `y = 2.65`). In `numberWallTexture`, increase figure label and chip font sizes for phone legibility, and balance multi-row chips evenly (`Math.ceil(chips.length / rowCount)` per row, giving 4 + 4 for Lending instead of 7 + 1 orphan). Tune `VIEW.work` (`width: 5.2, height: 4.5, exact: true`) so both desktop and `360px` mobile frame the full number wall and plinth.
5. **Fade on 180-degree opposite-wall turns (`exhibits.ts`, `tests/gallery.test.ts`):** Update `transitionBetween(from, to)` to `from.room === to.room && from.rotationY === to.rotationY ? "walk" : "fade"`. Update `tests/gallery.test.ts` to assert same-wall glides (`work-0` to `work-1`, `project-0` to `project-1`, `project-2` to `project-3`, `intro` to `ai`) and opposite-wall / cross-room fades (`work-1` to `work-2`, `project-1` to `project-2`).
6. **Fix Ask drawer collision (`Gallery.tsx`, `Gallery.module.css`):** Size `.askPanel` to its content (`height: fit-content; max-height: calc(100% - 6rem); bottom: auto;`) and hide `.caption` while `askOpen` is true (keeping Escape and close button to return cleanly). This prevents the drawer from covering the stepper buttons and removes the empty bottom area.
7. **Fix Lobby framing on desktop and mobile (`exhibits.ts`, `decor.ts`, `Scene.tsx`):**
   - Desktop: raise `intro` camera `target.y` (around `2.05` to `2.15`) and lower the `"Bilal Minhas"` wall sign slightly (around `y = 3.15` to `3.25`) so the top tabs never sit on top of the name sign and empty floor area is reduced. Sharpen Lobby sign and Kiosk `textTexture` resolution.
   - Mobile: move `workRoom.doorX` and `projectsRoom.doorX` closer to centre (around `±3.8` to `±4.2`, keeping kiosk plants clear of `doorSpan` so `tests/gallery.test.ts` decor checks pass). Gently widen `CameraRig` FOV on narrow portrait viewports (`aspect < 0.75`, roughly `62` to `65°` at Lobby intro) so both `Work` and `Projects` doorways remain visible on `375×812` and `360×780` phones.

### Architectural craft
Files: `src/components/gallery/Scene.tsx`, `src/components/gallery/textures.ts`

Keep everything always light, generated in code, and strictly words-only (zero real Novuna or Wren UI):

1. **Overhead track lighting and painted wall wash:** Add slim matte-navy ceiling track rails parallel to exhibit walls with angled cylindrical track heads aimed at each exhibit, plus subtle procedural radial-gradient `wallWashTexture()` translucent planes behind each project frame and number wall (properly disposed on cleanup; avoid heavy dynamic `spotLight` shadows).
2. **Crisp white inner mat on `ProjectFrame`:** Outer navy frame, recessed warm-white museum mat board, and inset `16:10` screenshot so dark screenshots (`Bin Day`, `PostGameClarity`) feel intentionally gallery-mounted.
3. **Tiered museum plinths:** Stepped navy base kick, crisp white column, and subtle recessed top cap with a thin navy accent inlay.
4. **Abstract animated screen on MyNPF `Phone`:** Generic geometric glowing UI bars and cards (no text, no logos, nothing from the real Novuna app) that gently pulse and ripple when clicked.

### Mobile gallery UX and touch discoverability
Files: `src/components/gallery/Gallery.tsx`, `src/components/gallery/Gallery.module.css`, `src/lib/gallery/exhibits.ts`, `scripts/check-ui.mjs`

- Slim the mobile caption by about 80 px: place the eyebrow and compact `← 1 of 4 →` stepper on the same top row on narrow screens, tighten vertical padding and gaps, and shorten `"Read the case study"` to `"Case study"` in `exhibits.ts`.
- Add a subtle `"Step closer"` / `"Step back"` button in the caption actions for `project` and `work` exhibits, calling `select(index)` so touch and keyboard users can step closer and trigger plinth animations without hover tooltips.
- Extend `scripts/check-ui.mjs` to test mobile (`360×780`) `/gallery`: caption height budget, Ask drawer open/close with zero caption overlap, and the `"Step closer"` / `"Step back"` toggle.

### Verification for PR 3
- Run:
  - `npm run lint`
  - `npm run typecheck`
  - `npm test`
  - `NEXT_TELEMETRY_DISABLED=1 npm run build:next`
  - `NEXT_TELEMETRY_DISABLED=1 npm run test:ui`
  - `NEXT_TELEMETRY_DISABLED=1 npm run lighthouse`
- Capture and visually inspect headless Chromium SwiftShader screenshots of Lobby, Work 1/2/3, Projects, and Ask drawer at both `1280×800` and `360×780`.
