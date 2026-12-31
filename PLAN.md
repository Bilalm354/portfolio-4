# Portfolio 4: plan

Living plan for the new bilalminhas.com. Update it as decisions change.

## 1. Goals and constraints

| | Decision |
|---|---|
| Target roles | Full-stack & mobile Software Engineer who builds with agentic development (decided 14 December 2026; was "Software & AI Engineer") |
| Main audience | Recruiters (60-second skim), then engineers who dig deeper |
| Feel | Clean, minimalist, crisp. Light mode: white with navy text and accents. Dark mode: navy with white text and accents (December 2026) |
| Message | Full-stack & mobile software engineer who builds reliable software with agentic development; modest and friendly in tone; facts match the CV (14 December 2026, see §11) |
| Running cost | **£0.** No paid APIs, no server-side LLM, nothing anyone can abuse to run up a bill |
| Time | About 3 hours a week. Not urgent, but a working site soon |
| Professional work | Words only: no screenshots, diagrams or code from Novuna or Wren |
| Privacy | No phone number on the site. Email link only |
| Domain | **Live at www.bilalminhas.com** (apex redirects to www; December 2026) |

**Main idea:** the site should show the skills simply by existing. It runs AI **in the visitor's browser**: free, private, impossible to abuse, and unusual enough that an AI-engineering interviewer will ask about it.

## 2. Two modes, one source of content

```
                 content/  (typed TypeScript: profile, jobs, projects, skills)
                     │
      ┌──────────────┼───────────────────┐
      ▼              ▼                   ▼
  Regular mode    Gallery mode       Ask (in-browser AI)
  (default, /)    (/gallery, 3D,     embeddings index built at
  fast, SEO,      lazy-loaded)       deploy time; the query is
  accessible                         embedded on the visitor's device
      └──────────── shared "Ask" bar ◄───┘
```

- **Regular mode** is the default: static pages, very fast, perfect Lighthouse, works without JavaScript.
- **Gallery mode** is an opt-in "Enter the gallery" link. It loads separately, so regular mode never pays for three.js.
- Every project, job and skill is written once in `content/` and feeds both modes, the Ask index and the OG images.

## 3. Ask: AI that costs nothing

**v1 (phase 2): semantic search with citations, all on the device.**

```
 build time (CI)                              visitor's browser
 ───────────────                              ─────────────────
 content/ ──► split into chunks               question
   ──► embed with a small open model              │
       (e.g. all-MiniLM-L6-v2, ~23 MB,           ▼
        quantised)                         same model via transformers.js
   ──► public/ask-index.json (vectors)    (downloaded only on first use,
                                            then cached by the browser)
                                                 │ cosine similarity
                                                 ▼
                                    top answers, each with a link to its
                                    source section ("from: Kart Racer 3")
                                    + intent → action (open project,
                                      fly to exhibit in gallery mode)
```

- No server, no API key, no bill, nothing to rate-limit.
- **Evals in CI:** a labelled set of about 40 recruiter-style questions ("has he used AWS?", "any React Native?") with the section each should find. GitHub Actions reports hit@1 and hit@3 and fails the build if they drop. This is what makes it AI engineering rather than a demo.
- **"How this site works" page:** the architecture, model size, eval scores from the latest CI run, and "this answer was computed on your device in N ms".

**v2 (later, needs a decision first, see §7):** an opt-in local LLM (WebGPU, a small model of about 0.5–1.5 GB) that writes a short answer from the retrieved chunks. It's still free and on-device, but the download is heavy, so it's never the default.

## 4. Gallery mode (3D)

**Agreed design for v1 (phase 3, decided December 2026):**

| | Decision |
|---|---|
| Space | **One long hall** with three zones: Projects, Work, and an AI kiosk at the far end. More rooms can come later |
| Library | **React Three Fiber + drei**, loaded only on `/gallery`, so regular mode never downloads three.js |
| Project screens | **One static WebP screenshot per project**, captured from the live site by a script (`npm run gallery:shots`) and committed to `public/gallery/` |
| Work exhibits | **Plain plinths** with a small generated shape and a **plaque** with the CV wording. Words only. The abstract sculptures stay deferred (§7) |
| Navigation | **Click or tap** an exhibit and the camera glides to it. **Prev/next** buttons and the arrow keys step through a fixed tour. No free walking. *Since 14 December 2026:* click the exhibit you are at to interact, click a doorway to change room, and the camera walks between stops. Drag-to-look was tried and removed |
| Ask | The same Ask component as an overlay. Each result has a **"Show me"** button that glides the camera to its exhibit |
| Fallback | No WebGL: a card linking to the regular site. Reduced motion or a small or low-end device: a calm notice with **"Regular site"** and **"Try anyway"** |
| Entry | "Gallery" in the nav, plus a quiet text link under the hero buttons |
| Look | Light only: soft off-white walls, pale wood floor, **navy** accent (`#1a3470`) on frames and plaques, gentle ambient light, slow camera moves |

```
  entrance ─► [ Projects: Kart Racer 3 · Bin Day · PostGameClarity · TwoWay ]
           ─► [ Work: Novuna MyNPF · Novuna lending · Wren ] ─► [ AI kiosk ]
```

Exhibits are generated from `src/content/` (projects, experience), so the hall, the plaques and the Ask "Show me" targets never drift from the regular site. Each exhibit has an id that matches an Ask source slug.

**Build steps:** (1) route, lazy loading and fallback; (2) the hall and the camera tour; (3) project screens and plaques; (4) work plinths; (5) Ask overlay with "Show me"; (6) entry links, tests and polish. **All six done in the first pass** (December 2026). Next: real-device testing (iOS Safari, a mid-range Android), then Lighthouse on `/gallery`.

**How it's built:** `src/lib/gallery/` holds the pure parts (exhibit layout from content, device check), tested in `tests/gallery.test.ts`. `src/components/gallery/` holds the overlay UI (`Gallery.tsx`) and the R3F scene (`Scene.tsx`), loaded with `next/dynamic` (`ssr: false`), so three.js (about 245 KB gzipped) downloads only after the gallery opens. Plaques and the floor are drawn on canvases in code, with no font or model files. The camera frames each exhibit in the space beside the info card and pulls back on narrow screens.

### Gallery v2 (built 14 December 2026)

Decided with the owner (all four recommendations taken):

| | Decision |
|---|---|
| Rooms | **Lobby hub.** The lobby holds the AI kiosk and the owner's name, with two doorways in its back wall: **Projects** (left) and **Work** (right). The tour goes lobby → Projects → Work → back to the kiosk. The camera walked through the doorways at first; since replaced by glides and fades (below). Still no free walking |
| Number walls | **CV numbers only**, and a test checks every number appears word for word in the role's points: MyNPF "550,000 registered users", "2 million API requests a month"; lending "225,000+ applications", "100+ production incidents resolved"; Wren "Web ↔ 3D, planner and renderer kept in sync" (no number). "40% less database load" and "14 releases" are not in the CV, so they are not used |
| Objects | **Generic, built in code, with subtle motion** only while you stand at them (none with reduced motion): a blank phone with a glowing screen (MyNPF), messages flowing along a queue between two services (lending), a low-poly L-shaped kitchen run turning slowly (Wren). Nothing from the real products |
| Tech marks | The tools named in each role's points, as navy chips on the number wall (`stack` in `experience.ts`, also tested against the points) |
| Look | Soft **contact shadows** (one per room, rendered once). Still always light; no night hall |
| Screenshots | Retaken at **2048 × 1280** (1280 × 800 layout at 1.6×) and checked by eye; since 14 December 2026, **2560 × 1600** (2×) |
| Links | Each project exhibit links to its case study and to the live site ("Play it", "Try it", "binday.org"), opening in a new tab |

Content for the gallery lives in `src/content/experience.ts` (`stack`, `figures`, `symbol`); the floor plan and paths in `src/lib/gallery/exhibits.ts` (`buildGallery`, `roomAt`, `wallSlot`, `transitionBetween`, `clampToRoom`).

**Calmer moves and direct navigation (14 December 2026).** The owner found the walks between exhibits uncomfortable (long camera trips through doorways and a 180° swing between alternating walls). Now:

- Exhibits hang **down one wall and back along the other** (`wallSlot`), so tour neighbours share a wall.
- Neighbours **glide**: a straight slide of 0.6–1.2 s with a sine ease and no turn. Anything else (another room, turning round, a long jump, Ask "Show me", reduced motion) **fades** to the wall colour in 0.22 s, jumps, and fades back (`transitionBetween`). The doorway walks (`travelPath`) are gone.
- **Projects list on the left, Work list on the right** (matching the rooms) on screens at least 64rem wide and 38rem tall; a **"Go to"** menu with Lobby, Projects and Work on smaller ones. The lobby card has **Projects** and **Work** buttons.

**Still to do:** try v2 on real phones (the Work room is 9 m wide, so number walls are only just fully visible at 360 px), then Lighthouse on `/gallery`.

**Less clunky, easier to find your way (14 December 2026).** The owner found the gallery clunky and hard to navigate. Decided with the owner (recommendations taken, plus hover labels and a guided tour):

| | Decision |
|---|---|
| Overlay | **One slim caption** at the bottom (eyebrow, title, one line, links, **More** for the full text and tags). The Projects/Work side lists and the "Go to" menu are gone, so the 3D view gets most of the screen |
| Navigation | **Room tabs** at the top: Lobby · Projects · Work · Ask (Ask goes to the kiosk and opens Ask). The nine unlabelled dots are replaced by "1 of 4" in the caption; at the end of a room the arrow names the next room ("Work →"). Arrow keys and swipe still step through the whole tour |
| Camera | **Quick and head-on.** Within a room, a 0.55–1.3 s slide that ends square-on, with the exhibit framed to fill the space between the tabs and the caption (`VIEW` in `Scene.tsx`, measured from the DOM). Changing room is a **fade-cut** of about 0.4 s; no more walks through doorways (`transitionBetween`) |
| Exhibits | The tiny plaques that repeated the card text are gone. Project frames are bigger (4 × 2.5 m) and at eye level (`FRAME_Y`) |
| Hover labels | With a mouse, a small label by the pointer says what a click does ("Bin Day", "Step closer", "Go into Work", "Back to the lobby") |
| Guided tour | ~~**Take the tour** autoplay~~: built, then removed at the owner's request |
| Resolution | Canvas textures drawn at 2× (number walls 1.5×), anisotropy 16, DPR up to 2.5, smoother curved geometry, 1024 px contact shadows, screenshots retaken at **2560 × 1600** |

*Open:* the owner tries it on a real phone. Ideas not taken this round: a mini-map, bigger number walls.

**Later the same day:** the owner removed **Take the tour** (didn't like it), and **professional work now comes before projects**: the Work room moved to the left, the tabs read Lobby · Work · Projects · Ask, and the tour goes lobby → Work → Projects → kiosk. A project permission rule in `.claude/settings.json` lets Claude squash-merge PRs without a prompt.

## 5. Content inventory (first drafts)

| Piece | One-liner | Stack highlights | Live |
|---|---|---|---|
| **Kart Racer 3** | Mobile-first 3D kart racer, ~170 KB gzipped, everything generated in code | three.js, deterministic 60 Hz sim, replays, 83 Vitest tests, Playwright on emulated phones, Vercel Functions + Neon leaderboard | kart-racer-3.vercel.app |
| **Bin Day** | Texts UK households the night before bin day; live with real users across 14 councils | Next.js, Supabase (RLS), Python worker, GitHub Actions sync, accuracy watchdogs, **Gemini AI issue triage** | binday.org |
| **PostGameClarity** | Garmin football analytics, local-first, with an AI coach brief | Next.js 16, IndexedDB, .fit parsing, ACWR/TRIMP, encrypted cookie sync | post-game-clarity-alpha.vercel.app |
| **TwoWay** | Ranks meetup cities by combined flights + hotel for people in different countries | Next.js 16 cache components, SerpApi live fares with a 12 h shared cache, free-tier quota guardrails | long-distance-trip-planner.vercel.app |
| **AI Print Shop** | AI print-on-demand store | Next.js, Gemini (Vercel AI Gateway), Stripe, Printify, Supabase | ai-print-shop.com |
| **Novuna: MyNPF app** | React Native / Expo app for 550k users, migrated from Java/Angular | RN, Expo, a11y in CI, 14 zero-downtime releases | words only |
| **Novuna: lending platform** | Polling to EventBridge/SQS: 40% less DB load, no lost applications | AWS, Node microservices, GDPR retention, SME on 100+ incidents | words only |
| **Wren Kitchens** | 3D/VR kitchen planner; WebSocket sync between web and Unity | C#, Unity, TypeScript, React | words only |

## 6. Phases (about 3 h a week; Claude Code does most of the typing)

| Phase | What ships | Rough time |
|---|---|---|
| **0. Planning** (this session) | This plan; project READMEs updated | done |
| **1. Regular site live** | Next.js (static), content model, home/about, work, projects, contact; deployed on Vercel | **done** (domain switch pending) |
| **2. Ask v1 + evals** | In-browser semantic search, citations, eval set in CI, "How this site works" page | **done** (89% right answer first, 94% in top 3 as of 14 December 2026; CI gates at 85% and 90%) |
| **3. Gallery v1** | R3F gallery, one hall, click-to-travel, plaques, Ask drives the camera, fallbacks (design in §4) | **done**; v2 in §11 |
| **4. Polish** | OG images, analytics (free tier, privacy-friendly), Lighthouse gate in CI, case-study pages | 1–2 weeks |
| **Next** | See §11 | — |

Stack: Next.js (App Router, static export where possible), TypeScript, CSS Modules, React Three Fiber + drei for the gallery, transformers.js for Ask, Vitest + Playwright, GitHub Actions, Vercel Hobby (free).

## 7. Deferred ideas: decided 14 December 2026

| Idea | Decision |
|---|---|
| Local LLM answers (Ask v2) | **Dropped.** The download is too heavy for recruiters, and Ask already shows on-device AI |
| Abstract sculptures for work exhibits | **Replaced** by number walls, a symbolic object per role and tech-stack symbols (§11, gallery v2) |
| Arcade cabinet playing Kart Racer 3 | **Dropped.** A "Play it" link on each project exhibit does the job |
| Free-walk controls | **Dropped.** Click-to-travel stays |
| Dedicated AI project (Bin Day extraction agent) | **Not planned.** It matters less now the positioning is software engineering with agentic development |
| Blog / write-ups | **Dropped** |
| Gallery soft shadows, dark "night" hall | **Dropped.** Polish nobody hiring will notice |
| Side feedback banner | **Dropped.** It looks unfinished and a form needs a backend. A footer "Feedback" mailto link instead |

## 8. Open questions: answered

- **Domain:** moved. `www.bilalminhas.com` is primary on Vercel and `bilalminhas.com` 308-redirects to it.
- **LinkedIn:** https://www.linkedin.com/in/bilal-minhas-29380b168
- **CV:** the Google Doc, with the phone number removed (14 December 2026). The site links to its PDF export: `https://docs.google.com/document/d/1FHzaHQE2R8jK0bv6rl2TZqD8Hq2swN-KYv-3TuFMG74/export?format=pdf`. Never commit a copy of the CV with a phone number.
- **AI Print Shop:** shown since 25 December 2026, as the fifth project (it was hidden before).
- **Email:** the Gmail address already on the site.
- **Styling:** CSS Modules (done).

## 9. Things found while reviewing the repos

- **PostGameClarity: weak cookie key fallback.** `src/lib/garmin/auth.ts` derives the AES key from `APP_SESSION_SECRET`, and otherwise falls back to `VERCEL_PROJECT_ID`, the production URL or a constant. Those are guessable, so the "encrypted" Garmin key isn't really protected unless `APP_SESSION_SECRET` is set. Fix: set the secret on Vercel and make the code refuse to run in production without it. Worth fixing before an interviewer reads it.
- **Phone number and partner's name in public repos.** Bin Day's `docs/SPEC.md` and `CLAUDE.md` contain your phone number. The README copy has been removed, but it remains in git history. TwoWay names your partner in its code defaults and `SPEC.md`.
- **TwoWay's `SPEC.md`** had unresolved merge-conflict markers (fixed).

## 10. Handover (first pass, December 2026)

Superseded by §11. Still true:

- **Content follows the CV (14 December 2026):** the Google Doc "BilalMinhasCV" is the source of truth. Role "Full-Stack & Mobile Software Engineer", headline "I'm a software engineer who enjoys building useful, reliable apps" (no full stop; toned down: the owner wants a modest, friendly voice, not boastful), intro, experience (Wren now split into two roles), skills and education were rewritten from it, and a LinkedIn button was added. Claims not in the CV ("architected", "led", "40% less database load") were removed. When the CV changes, update `src/content/` to match. Never copy the phone number from it.
- **Colours:** light mode is white `#ffffff` with navy ink `#0d1b3e` and a navy accent `#1a3470`. Dark mode is navy `#0b1733` with white text and white primary buttons. The 3D gallery is always light, with the navy accent. Tokens are at the top of `src/app/globals.css`.
- **The gallery's nav link is hidden below 392 px wide** so the nav fits. The hero still links to it.
- **Gallery screenshots** are committed WebPs from `npm run gallery:shots`. The script opens TwoWay's built-in demo trip (made-up travellers) and removes phone numbers. Re-run it when a project's look changes, and check the images before committing.

## 11. Next steps, in priority order (agreed 14 December 2026)

The owner is applying for jobs now, so what a recruiter sees first comes first.

1. **CV and links** (done 14 December 2026)
   - Add a `/cv` route that redirects to the Google Doc PDF export (§8), so the site has one clean URL and the owner only edits the Doc.
   - Add LinkedIn to `profile.ts`, the header or hero buttons, and the contact section.
2. **Positioning** (done 14 December 2026: headline "I build reliable web and mobile apps with coding agents, and tests that keep them honest"; About has a "How I work with coding agents" paragraph; Skills "AI" became "AI-assisted development", from the CV; contact text no longer says AI engineering; 3 new Ask evals)
   - Role: **"Full-Stack & Mobile Software Engineer"**, matching the CV and LinkedIn.
   - New headline about agentic development, for example "I ship reliable software fast, using agentic development with tests that keep it honest." Remove "AI Engineer" wording.
   - Update the About text and `siteUrl` (`https://www.bilalminhas.com`, the primary domain), then add or update Ask eval questions (e.g. "Does he use AI agents?").
3. **Regular site fixes** (done 14–15 December 2026)
   - **Experience:** group roles under each company (Novuna once, with three roles). Put a hairline divider between roles in the right-hand column only; keep full-width lines for sections.
   - **Skills:** move out of About into their own small grid.
   - **Dark-mode contrast:** text already passes (muted is 8.9:1 on cards), but `--line` is 1.5:1. Brighten lines and card borders, and make chip text and date labels a little larger.
   - **Project cards:** add one result each (users, councils, size, load time). **Done:** Bin Day now displays "Live across 11 UK councils with daily schedule syncs and accuracy watchdogs" (from `bin-scraper` README).
   - **Footer:** add a "Feedback" mailto link.
   - **Redirect `bilal-minhas.vercel.app`** to `www.bilalminhas.com` to avoid duplicate content. Done in `next.config.ts` (308, matched on host), next to the `/cv` redirect.
   - **Ask evals:** back above 85% (14 December 2026): **89% right answer first**, 94% in the top 3 (still 89% after the later headline changes; "Has he worked with AWS?" now also accepts the intro, which names AWS, and the Ask contact passage says he is looking for a role). Two changes: vectors are centred (0.3 × the mean passage vector taken away, so broad "About me" passages stop winning every question), and only projects keep their name in the embedded text. Keyword weight is now 0.25 and the "don't know" threshold 0.36 (same decline rates as before). The CI gate is now 85% / 90%. `ASK_DEBUG=1 npm run ask` lists the questions whose first answer is wrong and the score spread.
4. **"How I build" section** (done in PR #10, live at `/how-it-works#how-i-build`): the agentic workflow behind this site. Written plans, AGENTS.md, CI that gates on lint, types, tests and Ask evals. The repo is the proof.
5. **Gallery v2** (done 14 December 2026; see §4 "Gallery v2")
   - **Rooms:** a lobby with the AI kiosk, then a **Projects room** and a **Work room**.
   - **Screenshots:** retake at 2× (2048×1280, now 1024×640) and check each by eye.
   - **Work exhibits:** replace the cubes with (a) **number walls**, big wall type such as "550,000 users", "£1.7B+ a year", "14 releases" (only numbers in the CV: "40% less database load" was removed in the CV pass); (b) **one symbolic object per role**, all generic (a blank phone for MyNPF, particles flowing through queues for the lending platform, a low-poly kitchen for Wren); (c) **tech-stack symbols** as simple navy marks. Words-only rule still applies: nothing from the real products.
   - **"Play it" link** to the live site on each project exhibit.
6. **Checks**
   - The owner tries the gallery on real phones (iOS Safari, a mid-range Android).
   - ~~Lighthouse on `/` and `/gallery`, then a Lighthouse gate in CI.~~ **Done in PR 3** (`.lighthouserc.json` + `.github/workflows/ci.yml`, plus Playwright UI/responsive/deep-link checks via `npm run test:ui`).
   - ~~Fix the 7 px nav overflow at 320 px.~~ **Done in PR 1** (with manual theme toggle included).

7. **Gallery interactions** (done 14 December 2026; drag-to-look was later removed, see 9): click the current exhibit to step closer (work objects spin or rush; kiosk opens Ask), doorways are clickable. *Open:* the owner tries it on a real phone; maybe keyboard look-around (e.g. Q/E).

8. **Walks between stops** (done 14 December 2026): Next/Previous now walk the camera inside a room and fade-cut across rooms (cross-room walk path helper removed in PR 3). *Open:* the owner checks it feels calm on a real phone; tune `duration` in `CameraRig` if it feels slow or fast.

9. **Bigger, livelier rooms** (done 14 December 2026): the owner didn't like drag-to-look, so it was removed (swipe is back on phones). Rooms are larger (13 m wide, 6 m walls, 15 m lobby, 3.2 m doorways) and have skylights, windows with a drawn sky and hills, low-poly plants, and four slow walking figures (still with reduced motion; throttled to active room only in PR 3).

## 12. Review & stacked PR roadmap (15–16 December 2026)

Decided with the owner after a full codebase review:

- **"How I build" showcase (§11 item 4):** deferred for now to prioritise bugs, layout alignment, and polish first.
- **PR 1 (`feat/infra-branding-ask-polish` — merged as `15f2a06`, live):**
  - Custom navy `"BM"` monogram icons (`src/app/icon.svg`, `src/app/apple-icon.tsx`, `src/app/favicon.ico`) replacing the default Next.js `"N"` favicon.
  - Real Newsreader & Inter `.woff` fonts loaded into `src/app/opengraph-image.tsx` (instead of Linux sans fallback).
  - `headers()` in `next.config.ts`: `Cache-Control` for `/models/:path*` (30 days), `/ort/:path*` (7 days), and `/gallery/:path*` (7 days), plus baseline security headers and CSP (`'wasm-unsafe-eval'` and `worker-src 'self' blob:` for on-device Ask; preview `vercel.live` rules gated on `VERCEL_ENV === "preview"`).
  - 320 px nav overflow fixed + subtle manual light/dark theme toggle in the header (`ThemeToggle.tsx`, defaulting to OS preference, pre-paint `<head>` script so there is no flash; gallery remains light).
  - Schema.org `Person` JSON-LD on `/` (`src/lib/jsonld.ts`) and Vercel Web Analytics (`@vercel/analytics/next`, £0 Hobby tier: 50k events/month, pauses at cap).
  - Ask UX & evals: removed 23 MB model preload on chip hover / empty focus; updated placeholder & suggestion chips to match current React Native + AI-agent CV positioning; fixed the 2 remaining top-3 misses (`97%` hit@1, `100%` hit@3, CI gates raised to `90%` / `94%`).
  - Deduplicated `npm run ask` in GitHub Actions CI (`build:next`) and cached `.cache/models`.
- **PR 2 (`feat/home-order-and-project-visuals` — merged as `4ab2214`, live):**
  - Moved Experience above Projects on `/` and in the top nav (`Experience · Projects · Contact · Gallery`) to match the 3D gallery order.
  - Added 16:10 screenshot thumbnails to home project cards and framed hero screenshots (`preload` + `fetchPriority="high"`) to `/projects/[slug]` case-study pages.
  - Added static per-project OpenGraph PNG cards (`src/app/projects/[slug]/opengraph-image.tsx`) using module-scope `ogFonts`.
  - Updated Bin Day's card `result` in `src/content/projects.ts` to `"Live across 11 UK councils with daily schedule syncs and accuracy watchdogs"` and added a test confirming every project's screenshot exists on disk.
- **PR 3 (`feat/gallery-perf-a11y-and-ci` — done):**
  - Gallery battery & GPU memory fixes in `Decor.tsx` / `Scene.tsx` (animate only active-room walkers on a shared ~25 fps timer paused when tab hidden, share sky textures across skylights/windows, StrictMode-safe `dispose()` on procedural canvas textures, and remove unused cross-room `walkPath` code).
  - Set `inert` and `aria-hidden` on background skip-link, header, and footer while `/gallery` is open.
  - Added URL deep-linking (`/gallery?exhibit=<slug>`) synced via `history.replaceState` and `"View in 3D gallery →"` buttons on case-study pages (`@vercel/analytics` gated on `VERCEL` env var so local/CI checks have zero 404 console errors).
  - Added Playwright responsive/overflow/deep-link/a11y checks (`npm run test:ui`) and a Lighthouse CI gate (`npm run lighthouse`) in GitHub Actions CI.

## 13. Site and gallery upgrade roadmap (December 2026)

Reviewed the live site (`www.bilalminhas.com`), the 3D gallery (`/gallery`), and the codebase across desktop (`1280×800`) and mobile (`375×812`). Full engineering breakdown and acceptance checks live in `docs/site-and-gallery-upgrade-plan.md`.

### Locked decisions
- **Tone and guardrails:** Same modest, CV-verified voice, £0 cost, no phone numbers, no private names, words only for Novuna and Wren. Regular-site external links stay normal navigation. Gallery stays always light, generated in code, click-to-travel only.
- **PR 1 (`feat/main-site-hero-screenshots-ask`, merged in #9 as `73a56bd`, live):** Shorten hero headline (~10 words) and tighten spacing so CTAs fit above the fold on `1280×800` with a subtle CV key-numbers strip (`6 years`, `550,000` users, `£1.7B+` lending). Rename nav `"Experience"` to `"Work"` so `Gallery` stays visible on phones (`320px` and `360px`). Show role `stack` tags under Experience. Recapture active project screenshots (`post-game-clarity` sample dashboard, `twoway` results, `bin-day` postcode result; redact phone numbers and swap second traveller to `"Sam"`). Align project card footers, balance About into 2 columns on desktop, shorten wrapping skill pills, speed up `.fade-in` to `0.25s`, and polish Ask (clear results when emptied, shorter placeholder, avoid repeating hero bio `about-intro` as hit #1 for suggestion chips).
- **PR 2 (`feat/how-it-works-diagram-and-agent-workflow`, merged in #10 as `e91b7a5`, live):** Replace the clipped `/how-it-works` ASCII pipeline with a responsive HTML/CSS (or SVG) diagram, tidy mobile table wrapping, and build the deferred `"How I build with agents"` section (§11 item 4) linked from About.
- **PR 3 (`feat/gallery-fixes-craft-and-mobile-ux`, merged in #11 as `1cc1e43`, live):** Fix cross-room raycasting through walls, split `<Suspense>` to stop Lobby pop-in, fix `Kitchen` and `Queue` plinth overhangs, widen `WORK_SPACING` to `9.5` and balance number-wall chips, fade on 180-degree opposite-wall turns, fix Ask drawer colliding with the caption, and fix Lobby framing (desktop sign/tab clearance and portrait doorway framing). Add quiet architectural craft (ceiling track lights with painted wall wash, crisp white inner mat on frames, tiered plinths, abstract animated bars on the MyNPF phone). Slim mobile caption (~80 px shorter), enlarge number-wall labels/chips for phones, and add a `"Step closer"` / `"Step back"` caption button for touch users.

### Live Bin Day numbers (31 December 2026)

Bin Day's card and link preview image read the council and reminder counts from `https://www.binday.org/api/stats` (cached for an hour) instead of hand-edited numbers. If Bin Day can't be reached, the site shows `BIN_DAY_COUNCILS` from `src/content/projects.ts` and leaves the reminders out. The Bin Day screenshot leaves the council count out, so it can't go stale.

`/linkedin` is the home page at its own address, so visits from LinkedIn posts are counted separately.

### Still open

Try the upgraded `/gallery` on a real iOS or Android phone to check the portrait Lobby doorways, slim caption, and `Step closer` button in hand.
