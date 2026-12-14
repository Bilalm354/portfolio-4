// Captures one screenshot per live project for the gallery's "screens".
// Run by hand when a project's look changes: `npm run gallery:shots`.
// Uses the Playwright that is installed globally on the machine; it is not a project dependency.
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const targets = {
  "kart-racer-3": { url: "https://kart-racer-3.vercel.app" },
  "bin-day": { url: "https://www.binday.org" },
  "post-game-clarity": { url: "https://post-game-clarity-alpha.vercel.app" },
  twoway: {
    url: "https://long-distance-trip-planner.vercel.app",
    // Keep real people other than the owner out of the picture.
    prepare: (page) => page.fill('input[placeholder="Traveler 2"]', "Sam"),
  },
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

await mkdir("public/gallery", { recursive: true });
const browser = await chromium.launch();
for (const [slug, { url, prepare }] of Object.entries(targets)) {
  // A desktop layout at 2× gives 2560 × 1600, sharp when the camera steps close on a high-density screen.
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, colorScheme: "light" });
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
await browser.close();
