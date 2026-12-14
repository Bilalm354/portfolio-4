# Portfolio 4: plan

Living plan for the new bilalminhas.com. Update it as decisions change.

## 1. Goals and constraints

| | Decision |
|---|---|
| Target roles | Full-stack & mobile Software Engineer, AI Engineer |
| Main audience | Recruiters (60-second skim), then engineers who dig deeper |
| Feel | Clean, minimalist, crisp. Light mode: white with navy text and accents. Dark mode: navy with white text and accents (December 2026) |
| Message | Full-stack & mobile engineer, modest and friendly in tone; facts match the CV (14 December 2026) |
| Running cost | **£0.** No paid APIs, no server-side LLM, nothing anyone can abuse to run up a bill |
| Time | About 3 hours a week. Not urgent, but a working site soon |
| Professional work | Words only: no screenshots, diagrams or code from Novuna or Wren |
| Privacy | No phone number on the site. Email link only |
| Domain | Hosted on Vercel now; bilalminhas.com to be transferred later (see §8) |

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
| Navigation | **Click or tap** an exhibit and the camera glides to it. **Prev/next** buttons, the arrow keys and swipe step through a fixed tour. No free walking |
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
| Rooms | **Lobby hub.** The lobby holds the AI kiosk and the owner's name, with two doorways in its back wall: **Projects** (left) and **Work** (right). The tour goes lobby → Projects → Work → back to the kiosk. The camera walks through the doorways (`travelPath`), never through walls. Still no free walking |
| Number walls | **CV numbers only**, and a test checks every number appears word for word in the role's points: MyNPF "550,000 registered users", "2 million API requests a month"; lending "225,000+ applications", "100+ production incidents resolved"; Wren "Web ↔ 3D, planner and renderer kept in sync" (no number). "40% less database load" and "14 releases" are not in the CV, so they are not used |
| Objects | **Generic, built in code, with subtle motion** only while you stand at them (none with reduced motion): a blank phone with a glowing screen (MyNPF), messages flowing along a queue between two services (lending), a low-poly L-shaped kitchen run turning slowly (Wren). Nothing from the real products |
| Tech marks | The tools named in each role's points, as navy chips on the number wall (`stack` in `experience.ts`, also tested against the points) |
| Look | Soft **contact shadows** (one per room, rendered once). Still always light; no night hall |
| Screenshots | Retaken at **2048 × 1280** (1280 × 800 layout at 1.6×) and checked by eye |
| Links | Each project exhibit links to its case study and to the live site ("Play it", "Try it", "binday.org"), opening in a new tab |

Content for the gallery lives in `src/content/experience.ts` (`stack`, `figures`, `symbol`); the floor plan and paths in `src/lib/gallery/exhibits.ts` (`buildGallery`, `roomAt`, `travelPath`, `clampToRoom`).

**Still to do:** try v2 on real phones (the Work room is 9 m wide, so number walls are only just fully visible at 360 px), then Lighthouse on `/gallery`.

## 5. Content inventory (first drafts)

| Piece | One-liner | Stack highlights | Live |
|---|---|---|---|
| **Kart Racer 3** | Mobile-first 3D kart racer, ~170 KB gzipped, everything generated in code | three.js, deterministic 60 Hz sim, replays, 83 Vitest tests, Playwright on emulated phones, Vercel Functions + Neon leaderboard | kart-racer-3.vercel.app |
| **Bin Day** | Texts UK households the night before bin day; live with real users across 11 councils | Next.js, Supabase (RLS), Python worker, GitHub Actions sync, accuracy watchdogs, **Gemini AI issue triage** | binday.org |
| **PostGameClarity** | Garmin football analytics, local-first, with an AI coach brief | Next.js 16, IndexedDB, .fit parsing, ACWR/TRIMP, encrypted cookie sync | post-game-clarity-alpha.vercel.app |
| **TwoWay** | Ranks meetup cities by combined flights + hotel for people in different countries | Next.js 16 cache components, SerpApi live fares with a 12 h shared cache, free-tier quota guardrails | long-distance-trip-planner.vercel.app |
| AI Print Shop (?) | AI print-on-demand store | Next.js, OpenAI, Stripe, Printify, Neon | ai-print-shop.com (to confirm) |
| **Novuna: MyNPF app** | React Native / Expo app for 550k users, migrated from Java/Angular | RN, Expo, a11y in CI, 14 zero-downtime releases | words only |
| **Novuna: lending platform** | Polling to EventBridge/SQS: 40% less DB load, no lost applications | AWS, Node microservices, GDPR retention, SME on 100+ incidents | words only |
| **Wren Kitchens** | 3D/VR kitchen planner; WebSocket sync between web and Unity | C#, Unity, TypeScript, React | words only |

## 6. Phases (about 3 h a week; Claude Code does most of the typing)

| Phase | What ships | Rough time |
|---|---|---|
| **0. Planning** (this session) | This plan; project READMEs updated | done |
| **1. Regular site live** | Next.js (static), content model, home/about, work, projects, contact; deployed on Vercel | **done** (domain switch pending) |
| **2. Ask v1 + evals** | In-browser semantic search, citations, eval set in CI, "How this site works" page | **done** (85% right answer first, 94% in top 3) |
| **3. Gallery v1** | R3F gallery, one hall, click-to-travel, plaques, Ask drives the camera, fallbacks (design in §4) | **in progress** |
| **4. Polish** | OG images, analytics (free tier, privacy-friendly), Lighthouse gate in CI, case-study pages | 1–2 weeks |
| **Later** (decide first, §7) | Local LLM answers, abstract work sculptures, arcade cabinet, free walking, a dedicated AI project | — |

Stack: Next.js (App Router, static export where possible), TypeScript, CSS Modules, React Three Fiber + drei for the gallery, transformers.js for Ask, Vitest + Playwright, GitHub Actions, Vercel Hobby (free).

## 7. Deferred: expensive in time or tokens, to discuss before building

1. **Local LLM answers (Ask v2).** Is a 0.5–1.5 GB optional download acceptable? Which devices must it work on?
2. **Abstract sculptures for work exhibits.** These are the most design-heavy part. Plain plaques could do first.
3. **Arcade cabinet that plays Kart Racer 3 in the gallery.** An iframe on a 3D screen is fiddly with input and on phones.
4. **Free-walk controls.** Phones make this hard. Is click-to-travel enough?
5. **A dedicated AI project.** Since the CV has little AI work, the best candidate is **extending Bin Day**: an LLM extraction agent that reads council web pages and PDFs to add councils the scraper library can't handle. It would use structured output and validation against the existing watchdogs, plus an eval set of known schedules, all on Gemini's free tier. It's a real product with real users, so it makes a strong interview story. Alternatives: an in-browser AI coach for PostGameClarity, or an eval harness for Bin Day's Gemini triage.
6. **Blog / write-ups.** One short write-up per project (decisions and trade-offs) helps engineers but costs writing time.

## 8. Open questions

- **Domain:** bilalminhas.com isn't in your Vercel account (only binday.org and ai-print-shop.com are). Which registrar is it with, and is it currently on GitHub Pages or Netlify? You'll need to change its DNS records to point at Vercel when phase 1 ships.
- **AI Print Shop:** is it still live and worth showing?
- **Links:** LinkedIn URL? Which email to show?
- **CV PDF:** offer a download? It would need a copy without the phone number.
- **Styling:** CSS Modules (like TwoWay) or Tailwind (like PostGameClarity)?

## 9. Things found while reviewing the repos

- **PostGameClarity: weak cookie key fallback.** `src/lib/garmin/auth.ts` derives the AES key from `APP_SESSION_SECRET`, and otherwise falls back to `VERCEL_PROJECT_ID`, the production URL or a constant. Those are guessable, so the "encrypted" Garmin key isn't really protected unless `APP_SESSION_SECRET` is set. Fix: set the secret on Vercel and make the code refuse to run in production without it. Worth fixing before an interviewer reads it.
- **Phone number and partner's name in public repos.** Bin Day's `docs/SPEC.md` and `CLAUDE.md` contain your phone number. The README copy has been removed, but it remains in git history. TwoWay names your partner in its code defaults and `SPEC.md`.
- **TwoWay's `SPEC.md`** had unresolved merge-conflict markers (fixed).

## 10. Handover: next tasks and decisions for Bilal (December 2026)

Decisions made without you, which you can overturn:

- **Content follows the CV (14 December 2026):** the Google Doc "BilalMinhasCV" is the source of truth. Role "Full-Stack & Mobile Software Engineer", headline "I'm a software engineer who enjoys building useful, reliable apps" (no full stop; toned down: the owner wants a modest, friendly voice, not boastful), intro, experience (Wren now split into two roles), skills and education were rewritten from it, and a LinkedIn button was added. Claims not in the CV ("architected", "led", "40% less database load") were removed. When the CV changes, update `src/content/` to match. Never copy the phone number from it.
- **Colours:** light mode is white `#ffffff` with navy ink `#0d1b3e` and a navy accent `#1a3470`. Dark mode is navy `#0b1733` with white text and white primary buttons. The 3D gallery is always light, with the navy accent. Tokens are at the top of `src/app/globals.css`.
- **The gallery's nav link is hidden below 392 px wide** so the nav fits. The hero still links to it.
- **Gallery screenshots** are committed WebPs from `npm run gallery:shots`. The script swaps the second TwoWay traveller's name for "Sam" and removes phone numbers. Re-run it when a project's look changes, and check the images before committing.

Next tasks, roughly in priority order:

1. **Try the gallery on real phones** (iOS Safari, a mid-range Android). Check that swipes, taps and frame rate feel right. Headless tests used software WebGL only.
2. **Lighthouse on `/gallery` and `/`**, then add the Lighthouse gate in CI (phase 4).
3. **The nav still overflows by about 7 px at 320 px wide** (very old phones). Possible fixes: a smaller name, or a menu button.
4. **The "about" text** still says "I care about the boring parts that make software trustworthy". It fits the new message, but you may want to mention AI engineering there too.
5. **Ask evals** are at 85% right answer first and 94% in the top 3. Consider adding eval questions about AI engineering and measurement in `src/lib/ask/evals.ts`.
6. **Phase 4 polish:** OG images per project, privacy-friendly analytics, case-study write-ups.

Decisions still open (yours to make):

- Everything in §7 (local LLM answers, abstract sculptures, arcade cabinet, free walking, a dedicated AI project, blog).
- Everything in §8 (domain move to bilalminhas.com, AI Print Shop, LinkedIn, a CV download).
- ~~Gallery v2~~: decided and built (§4, Gallery v2). A dark "night" hall was not wanted.
- **Ask evals dropped to 73% right answer first** (94% in the top 3) after the CV alignment; the build threshold still passes. Worth adding or adjusting eval questions.
