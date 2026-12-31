// Captures one screenshot per live project for the gallery's "screens".
// Run by hand when a project's look changes: `npm run gallery:shots`.
// Optional CLI filter: `node scripts/gallery-shots.mjs post-game-clarity twoway bin-day`.
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";
import sharp from "sharp";

const chromeCandidates = [
  process.env.CHROME_PATH,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);
const executablePath = chromeCandidates.find((path) => existsSync(path));

const targets = {
  "kart-racer-3": { url: "https://kart-racer-3.vercel.app" },
  "bin-day": {
    url: "https://www.binday.org",
    // Check a public council landmark postcode with zero personal details entered.
    prepare: async (page) => {
      const postcode = page.locator('input[placeholder*="SW1A"], input[name*="postcode" i], #postcode').first();
      await postcode.fill("N1C 4AG");
      await page.getByRole("button", { name: /^check$/i }).click();
      await page.getByText(/automatic lookup/i).waitFor({ state: "visible", timeout: 15_000 }).catch(() => {});
      await page.waitForTimeout(1000);
      // The council count goes out of date, so leave it out. The card shows the live one.
      await page.evaluate(() => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          node.textContent = node.textContent.replace(/ ?Live across \d+ councils? so far\..*$/, "");
        }
      });
    },
  },
  "post-game-clarity": {
    url: "https://post-game-clarity-alpha.vercel.app",
    prepare: async (page) => {
      await page.getByRole("button", { name: /load sample football data/i }).click();
      await page.getByText(/Your Football Summary/i).waitFor({ state: "visible", timeout: 15_000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const dismiss = page.getByRole("button", { name: /dismiss/i });
      if (await dismiss.isVisible().catch(() => false)) {
        await dismiss.click();
      }
      await page.waitForTimeout(500);
      await page.evaluate(() => {
        const summary = [...document.querySelectorAll("h2, h3")].find((el) =>
          /Your Football Summary/i.test(el.textContent ?? ""),
        );
        const card = summary?.closest("section, article, div[class*='border']");
        const top = card ? card.getBoundingClientRect().top + window.scrollY - 82 : 130;
        window.scrollTo(0, Math.max(0, top));
      });
      await page.waitForTimeout(1000);
    },
  },
  twoway: {
    // The built-in demo trip, whose travellers are made up.
    url: "https://long-distance-trip-planner.vercel.app/?t=Maya:MAN:underseat,Leo:DUB:underseat,Anna:RIX:underseat",
    prepare: async (page) => {
      // Let the map's planes finish flying.
      await page.waitForTimeout(6000);
    },
  },
  // Wide enough for the example products to sit side by side.
  "ai-print-shop": { url: "https://www.ai-print-shop.com", viewport: { width: 1600, height: 1000 } },
};

/** The site must never show a phone number, not even a placeholder one inside a screenshot. */
function redactPhoneNumbers() {
  const phone = /(\+44\s?|0)\d[\d\s]{8,11}\d/g;
  for (const input of document.querySelectorAll("input, textarea")) {
    input.placeholder = input.placeholder.replace(phone, "");
    if (phone.test(input.value)) input.value = "";
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    node.textContent = node.textContent.replace(phone, "");
  }
}

const only = process.argv.slice(2);
const entries = Object.entries(targets).filter(([slug]) => only.length === 0 || only.includes(slug));
if (entries.length === 0) {
  throw new Error(`No matching targets for: ${only.join(", ")}`);
}

await mkdir("public/gallery", { recursive: true });
const args = [
  "--enable-unsafe-swiftshader",
  "--use-angle=swiftshader",
  ...(process.platform === "linux" ? ["--no-sandbox", "--disable-dev-shm-usage"] : []),
];
const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : {}),
  args,
});
try {
  for (const [slug, { url, prepare, viewport = { width: 1280, height: 800 } }] of entries) {
    // A desktop layout at 2× gives 2560 × 1600, sharp when the camera steps close on a high-density screen.
    const page = await browser.newPage({
      viewport,
      deviceScaleFactor: 2560 / viewport.width,
      colorScheme: "light",
    });
    await page.goto(url, { waitUntil: "networkidle", timeout: 60_000 });
    await page.waitForTimeout(2500);
    await prepare?.(page);
    await page.evaluate(redactPhoneNumbers);
    await page.waitForTimeout(300);
    const png = await page.screenshot();
    await sharp(png).resize(2560, 1600).webp({ quality: 88, smartSubsample: true }).toFile(`public/gallery/${slug}.webp`);
    console.log(`saved public/gallery/${slug}.webp`);
    await page.close();
  }
} finally {
  await browser.close();
}
