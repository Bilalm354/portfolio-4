import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const port = Number(process.env.PORT ?? 3107);
const baseUrl = process.env.BASE_URL ?? `http://127.0.0.1:${port}`;
const ownServer = !process.env.BASE_URL;

const chromeCandidates = [
  process.env.CHROME_PATH,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);
const executablePath = chromeCandidates.find((path) => existsSync(path));

async function waitForReady(url, proc, getLogs) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error(`Next server exited early (${proc.exitCode}):\n${getLogs()}`);
    }
    try {
      const res = await fetch(`${url}/robots.txt`);
      if (res.ok) return;
    } catch {
      // Wait for server listener.
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for server at ${url}:\n${getLogs()}`);
}

function trackErrors(page, origin) {
  const consoleErrors = [];
  const pageErrors = [];
  const badResponses = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });
  page.on("response", (res) => {
    if (res.url().startsWith(origin) && res.status() >= 400) {
      badResponses.push(`${res.status()} ${res.url()}`);
    }
  });
  return { consoleErrors, pageErrors, badResponses };
}

function assertClean(errors, label) {
  assert.deepEqual(errors.consoleErrors, [], `${label}: unexpected console errors`);
  assert.deepEqual(errors.pageErrors, [], `${label}: unexpected page errors`);
  assert.deepEqual(errors.badResponses, [], `${label}: unexpected HTTP >= 400 responses`);
}

let serverLogs = "";
const server = ownServer
  ? spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], {
      detached: true,
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
      stdio: ["ignore", "pipe", "pipe"],
    })
  : null;

if (server) {
  server.stdout.on("data", (chunk) => {
    serverLogs += chunk.toString();
  });
  server.stderr.on("data", (chunk) => {
    serverLogs += chunk.toString();
  });
}

let browser;
try {
  if (server) await waitForReady(baseUrl, server, () => serverLogs);

  const assetPaths = [
    "/icon.svg",
    "/apple-icon",
    "/opengraph-image",
    "/projects/kart-racer-3/opengraph-image",
    "/projects/bin-day/opengraph-image",
  ];
  for (const path of assetPaths) {
    const res = await fetch(`${baseUrl}${path}`);
    assert.equal(res.status, 200, `Expected HTTP 200 for ${path}`);
  }

  const args = [
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
    ...(process.platform === "linux" ? ["--no-sandbox", "--disable-dev-shm-usage"] : []),
  ];
  browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    args,
  });

  const viewports = [
    { width: 320, height: 667 },
    { width: 360, height: 780 },
    { width: 1280, height: 800 },
  ];
  const routes = ["/", "/projects/kart-racer-3", "/projects/bin-day", "/how-it-works"];

  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport, colorScheme: "light" });
    const page = await context.newPage();
    const errors = trackErrors(page, baseUrl);
    for (const route of routes) {
      await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      assert.ok(
        overflow.scrollWidth <= overflow.innerWidth,
        `${route} @ ${viewport.width}x${viewport.height} overflowed (${overflow.scrollWidth} > ${overflow.innerWidth})`,
      );
      if (viewport.width === 1280 && route === "/") {
        const navOrder = await page.locator(".nav-links a").allTextContents();
        assert.deepEqual(navOrder, ["Experience", "Projects", "Contact", "Gallery"]);
        const order = await page.evaluate(() => {
          const exp = document.querySelector("#experience")?.getBoundingClientRect().top ?? 0;
          const proj = document.querySelector("#projects")?.getBoundingClientRect().top ?? 0;
          return { exp, proj };
        });
        assert.ok(order.exp > 0 && order.exp < order.proj, "Expected #experience above #projects");
      }
    }
    assertClean(errors, `viewport ${viewport.width}x${viewport.height}`);
    await context.close();
  }

  // Dark mode + ThemeToggle check on /.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: "dark" });
    const page = await context.newPage();
    const errors = trackErrors(page, baseUrl);
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    assert.ok(overflow, "Dark mode / overflowed desktop viewport");
    const toggle = page.locator('button[aria-label="Toggle colour theme"]');
    await toggle.click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "light");
    await toggle.click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
    assertClean(errors, "dark mode /");
    await context.close();
  }

  // Case study -> 3D gallery deep link, inert background a11y, stepping, and invalid-query fallback.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: "light" });
    const page = await context.newPage();
    const errors = trackErrors(page, baseUrl);

    await page.goto(`${baseUrl}/projects/bin-day`, { waitUntil: "networkidle" });
    const galleryLink = page.locator('a[href="/gallery?exhibit=bin-day"]');
    assert.equal(await galleryLink.isVisible(), true);
    await galleryLink.click();
    await page.waitForURL((u) => u.pathname === "/gallery" && u.searchParams.get("exhibit") === "bin-day");

    await page.waitForFunction(() => {
      const bg = [...document.querySelectorAll(".skip-link, .site-header, .site-footer")];
      return bg.length === 3 && bg.every((el) => el instanceof HTMLElement && el.inert && el.getAttribute("aria-hidden") === "true");
    });

    const tryAnyway = page.getByRole("button", { name: "Try anyway" });
    await page.locator("#exhibit-title, button:has-text('Try anyway')").first().waitFor();
    if (await tryAnyway.isVisible()) {
      await tryAnyway.click();
    }

    await page.waitForFunction(() => document.querySelector("#exhibit-title")?.textContent === "Bin Day");
    await page.waitForFunction(() => {
      const canvas = document.querySelector("canvas");
      if (!canvas) return false;
      const rect = canvas.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
    const inertInTour = await page.evaluate(() => {
      const bg = [...document.querySelectorAll(".skip-link, .site-header, .site-footer")];
      return bg.length === 3 && bg.every((el) => el instanceof HTMLElement && el.inert && el.getAttribute("aria-hidden") === "true");
    });
    assert.equal(inertInTour, true, "Background header/footer/skip-link must stay inert inside Tour");

    await page.locator('button[aria-label^="Next"]').click();
    await page.waitForFunction(() => document.querySelector("#exhibit-title")?.textContent === "PostGameClarity");
    await page.waitForFunction(() => new URL(window.location.href).searchParams.get("exhibit") === "post-game-clarity");

    await page.locator('a[aria-label="Back to the regular site"]').click();
    await page.waitForURL((u) => u.pathname === "/");
    await page.waitForFunction(() => {
      const bg = [...document.querySelectorAll(".skip-link, .site-header, .site-footer")];
      return bg.length === 3 && bg.every((el) => el instanceof HTMLElement && !el.inert && !el.hasAttribute("aria-hidden"));
    });

    await page.goto(`${baseUrl}/gallery?exhibit=unknown-slug`, { waitUntil: "networkidle" });
    await page.locator("#exhibit-title, button:has-text('Try anyway')").first().waitFor();
    if (await tryAnyway.isVisible()) {
      await tryAnyway.click();
    }
    await page.waitForFunction(() => document.querySelector("#exhibit-title")?.textContent === "Bilal Minhas");
    await page.waitForFunction(() => !new URLSearchParams(window.location.search).has("exhibit"));

    assertClean(errors, "gallery deep-link + a11y");
    await context.close();
  }

  console.log("UI checks passed across viewports, themes, OG/icon routes, deep-links, and inert a11y.");
} finally {
  if (browser) await browser.close();
  if (server?.pid) {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      // Ignore if already exited.
    }
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        try {
          process.kill(-server.pid, "SIGKILL");
        } catch {
          // Ignore if already exited.
        }
        resolve();
      }, 2000);
      server.once("exit", () => {
        clearTimeout(timer);
        resolve();
      });
    });
    server.stdout?.destroy();
    server.stderr?.destroy();
  }
}
