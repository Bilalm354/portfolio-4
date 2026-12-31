import type { Project } from "./types";

/** Shown only if Bin Day can't be reached. The site reads the live count, see src/lib/bin-day-stats.ts. */
export const BIN_DAY_COUNCILS = 14;

export const binDayResult = (councils: number, reminders?: number) =>
  reminders
    ? `Live across ${councils} UK councils, with ${reminders.toLocaleString("en-GB")} reminder texts sent and daily accuracy checks`
    : `Live across ${councils} UK councils with daily accuracy checks`;

const allProjects: Project[] = [
  {
    slug: "kart-racer-3",
    name: "Kart Racer 3",
    tagline: "A 3D kart racer in your phone's browser, with live races and a new track every day.",
    period: "2026",
    summary:
      "A low-poly arcade kart racer that runs in the browser on any phone or laptop. Drift to charge boosts, race seven AI rivals, take on friends live by sharing a link, or set a time on a new track generated every day. Every kart, track, tree and sound is made in code, so the whole game is about 265 KB gzipped.",
    result: "About 265 KB gzipped; every leaderboard run is re-simulated on the server",
    stack: ["TypeScript", "three.js", "Vite", "Vercel Functions", "Cloudflare Durable Objects", "Neon Postgres", "Vitest", "Playwright"],
    highlights: [
      {
        title: "A deterministic simulation",
        body: "Physics and race logic step at exactly 60 Hz with no rendering code, so a race is fully described by its inputs. Replays are bit-exact across browsers and the server, and whole eight-kart races run in tests without a browser.",
      },
      {
        title: "130 lines instead of 1.2 MB",
        body: "The first version used a physics engine (1.2 MB of gzipped WebAssembly) that was seven times bigger than the rest of the game at the time. Karts on a flat track only need circles against walls, so I replaced it with a small custom collision module.",
      },
      {
        title: "Tests that encode game feel",
        body: "Nearly 500 unit tests check design rules as well as code: every track has two hairpins, a driver who drifts beats one who doesn't, Easy is beatable by a novice. Playwright drives the real build on emulated iPhones and Pixels.",
      },
      {
        title: "Real-time multiplayer for up to four",
        body: "Friends join a live race by link or code. Each room is a Cloudflare Durable Object that passes kart positions between phones, and if someone drops out, their kart fades away and the race carries on.",
      },
      {
        title: "A leaderboard that checks your race",
        body: "The browser sends the inputs, not just a time. The server replays them through the same simulation and saves the result only if it matches exactly. It also rate-limits by a salted hash of the IP, and the game falls back to on-device scores without a database.",
      },
    ],
    live: { label: "Play it", href: "https://kart-racer-3.vercel.app" },
    source: { label: "Source", href: "https://github.com/bilalm354/kart-racer-3" },
  },
  {
    slug: "bin-day",
    name: "Bin Day",
    tagline: "Texts UK households the night before bin day. Live, with real users.",
    period: "2025 – now",
    summary:
      "Sign up with a postcode and Bin Day sends one short text the evening before collection, saying exactly which bins to put out. It covers councils that publish data in very different ways, checks its own accuracy every day, and uses AI to triage problems.",
    result: binDayResult(BIN_DAY_COUNCILS),
    stack: ["Next.js", "TypeScript", "Supabase Postgres", "Drizzle", "Python", "GitHub Actions", "Vercel Cron", "Gemini API"],
    highlights: [
      {
        title: "One pipeline, many councils",
        body: "Schedules come from council JSON APIs, calendar feeds, a Python worker that drives a real browser for JavaScript-heavy sites, or a rules engine for councils behind CAPTCHAs (which it never bypasses).",
      },
      {
        title: "Accuracy watchdogs",
        body: "Every sync rejects past or far-off dates, stray HTML and weekday drift, and checks GOV.UK bank holidays two weeks ahead. Anything odd raises an alert and a GitHub issue.",
      },
      {
        title: "AI issue triage",
        body: "When a scraper breaks or a resident reports a wrong reminder, a GitHub Action asks Gemini to investigate and posts a root-cause hypothesis and fix plan on the issue.",
      },
      {
        title: "Safe by default",
        body: "SMS sending defaults to a dry run, test mode only reaches an allowlist, and live mode is guarded by a database unique index against duplicates. No personal data appears in logs, alerts or issues.",
      },
    ],
    live: { label: "binday.org", href: "https://www.binday.org" },
    source: { label: "Source", href: "https://github.com/bilalm354/bin-scraper" },
  },
  {
    slug: "post-game-clarity",
    name: "PostGameClarity",
    tagline: "Garmin analytics for five-a-side footballers, stored on your own device.",
    period: "2026",
    summary:
      "Turns the heart-rate and GPS data from a Garmin watch into clear match reports: distance, sprints, work rate, heart-rate zones, a heat map of where you played, and whether your training load is rising too fast. Matches stay in the browser: no account and no database.",
    result: "No account and no database: every match stays on your device",
    stack: ["Next.js 16", "React 19", "TypeScript", "IndexedDB (Dexie)", "Recharts", "Vitest"],
    highlights: [
      {
        title: "Local-first",
        body: "Matches live in IndexedDB on the device. The server only fetches new activities from Garmin on your behalf, with your key kept in an encrypted HttpOnly cookie.",
      },
      {
        title: "Sports science in pure functions",
        body: "Sprint detection with GPS spike filtering, Banister TRIMP and the acute:chronic workload ratio are small, tested functions rather than chart code.",
      },
      {
        title: "An AI coach that costs nothing",
        body: "One tap turns the last four weeks into a compact brief for any chatbot. The work is choosing and shaping the data so a general model gives useful advice.",
      },
    ],
    live: { label: "Try it", href: "https://post-game-clarity-alpha.vercel.app" },
    source: { label: "Source", href: "https://github.com/bilalm354/post-game-clarity" },
  },
  {
    slug: "twoway",
    name: "TwoWay",
    tagline: "Finds the cheapest city to meet in when you live in different countries.",
    period: "2026",
    summary:
      "Compares meetup cities by the real combined cost: every traveller's flights and bag fees plus one shared hotel. An animated map shows everyone flying in, and each trip link shows its city and price when shared in a chat. It lines up arrival times, warns about split-airport traps and links straight to the booking pages.",
    result: "£0 to run: live fares from a free tier, cached for 12 hours",
    stack: ["Next.js 16", "React 19", "TypeScript", "SerpApi (Google Flights)", "Neon Postgres", "Vercel Runtime Cache", "Vitest", "Playwright"],
    highlights: [
      {
        title: "Free by design",
        body: "Works with no API key from a hand-checked seasonal route graph. Live fares come from a free tier of 250 searches a month, so lookups are on demand, cached for 12 hours across every visitor, and capped at 25 a day for the whole site.",
      },
      {
        title: "Pure, tested ranking",
        body: "Ranking, the live-price overlay, the weekend price heatmap and the cost split are pure TypeScript, tested without a browser. The app's own How it works page runs the same code to explain why a city wins.",
      },
      {
        title: "Fares that get better with use",
        body: "Every live fare is saved as a route, dates, price and time, with nothing about the visitor. Later visitors see when a fare was last seen, and the heatmap uses it in place of an estimate.",
      },
    ],
    live: { label: "Try it", href: "https://long-distance-trip-planner.vercel.app/?t=Maya:MAN:underseat,Leo:DUB:underseat,Anna:RIX:underseat" },
    source: { label: "Source", href: "https://github.com/bilalm354/long-distance-trip-planner" },
  },
  {
    slug: "ai-print-shop",
    name: "AI Print Shop",
    tagline: "Describe a design, get it printed on a product.",
    period: "2024 – now",
    summary:
      "An online shop, built with one other developer, that turns a sentence into a printed product. Describe a design, see it on t-shirts, hoodies, mugs, posters and canvases, and pay with Stripe. Printify then prints and ships it. Prices show in pounds or dollars, depending on where you are.",
    result: "A live shop: from a text prompt to a printed product",
    stack: ["Next.js", "TypeScript", "Gemini (Vercel AI Gateway)", "Stripe", "Printify", "Supabase Postgres", "Playwright"],
    highlights: [
      {
        title: "Checks before it generates",
        body: "A small Gemini model screens every prompt for brands, known characters and unsafe content before the image model runs. A blocked prompt gets a reason, and if the check itself fails, nothing is generated. Bot detection and request limits keep the AI bill under control.",
      },
      {
        title: "Paid first, printed once",
        body: "Only Stripe's payment webhook can send an order to the printer. It fetches the payment from Stripe again instead of trusting the message, and skips an order that has already been placed.",
      },
      {
        title: "Prices worked out on the server",
        body: "Each price comes from Printify's cost for that size and colour, plus shipping, tax and a live exchange rate. Checkout recalculates it and refuses a sale that would fall below a minimum profit.",
      },
    ],
    live: { label: "Visit the shop", href: "https://www.ai-print-shop.com" },
    source: { label: "Source", href: "https://github.com/bilal-and-haffi/ai-print-shop" },
  },
];

export const projects = allProjects.filter((project) => !project.draft);

export function getProject(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

export const projectImage = (slug: string) => `/gallery/${slug}.webp`;
