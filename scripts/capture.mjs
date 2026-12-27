#!/usr/bin/env node
/**
 * Reproduce the JACKY RUNWAY README screenshots from the production build.
 *   npm run build && npm run capture
 * Uses an already-installed Edge/Chrome through playwright-core (no download).
 */
import { existsSync } from "node:fs";
import { mkdir, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startStaticServer } from "./serve.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const docs = resolve(root, "docs");
if (!existsSync(resolve(root, "dist", "index.html"))) {
  console.error("dist/index.html is missing. Run `npm run build` first.");
  process.exit(1);
}
const candidates = [
  process.env.BROWSER_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];
const executablePath = candidates.find((candidate) => candidate && existsSync(candidate));
if (!executablePath) {
  console.error("No Edge/Chrome found. Set BROWSER_PATH.");
  process.exit(1);
}

await mkdir(docs, { recursive: true });
const preview = await startStaticServer({ port: 0, quiet: true });
const browser = await chromium.launch({ executablePath, headless: true, args: ["--disable-gpu"] });
const errors = [];
const watch = (page) => {
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
};
async function shot(page, name, fullPage = false) {
  const path = resolve(docs, name);
  await page.screenshot({ path, fullPage });
  console.log(`✓ docs/${name} · ${Math.round((await stat(path)).size / 1024)} KB`);
}
async function loaded(page) {
  await page.waitForSelector(".jr-tt-view.is-current");
  await page.waitForFunction(() => [...document.querySelectorAll(".jr-tt-view")].every((image) => image.complete && image.naturalWidth > 0), null, { timeout: 15_000 });
}

try {
  // 1) RUNWAY hero — look 01, front / side / back turntable in a white void.
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await desktop.newPage();
  watch(page);
  await page.goto(preview.url, { waitUntil: "domcontentloaded" });
  await loaded(page);
  await page.waitForTimeout(140);
  await shot(page, "screenshot-runway.png");

  // 2) The handoff described in the reference: gold exits left, emerald enters right,
  //    and the editorial column has already changed to Look 02.
  await page.waitForFunction(() => document.querySelector(".jr-count")?.textContent?.replace(/\s+/g, "").includes("02/04"), null, { timeout: 8000 });
  await page.waitForFunction(() => {
    const layers = [...document.querySelectorAll(".jr-layer")];
    const current = document.querySelector(".jr-layer.is-current");
    return layers.length === 2 && current && parseFloat(current.style.opacity) >= 0.999;
  }, null, { timeout: 3000 });
  await page.waitForTimeout(70);
  await shot(page, "screenshot-handoff.png");

  // 3) THE EDIT — freeze the current look on click and shop four real pieces.
  await page.locator(".jr-layer.is-current .jr-hit").dispatchEvent("click");
  await page.waitForTimeout(750);
  await shot(page, "screenshot-edit-drawer.png");
  await page.locator(".jr-piece .jr-add").first().click();
  await page.locator(".jr-add-whole").click();
  await page.waitForTimeout(220);
  await shot(page, "screenshot-edit-added.png");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(350);

  // 4) CART with the complete Emerald look — quantity controls and live total.
  await page.locator(".jr-cart-button").click();
  await page.waitForTimeout(520);
  await shot(page, "screenshot-cart.png");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(250);

  // 5) VIDEO STUDIO — the tucked-away white-balance bench.
  await page.locator(".jr-studio-toggle").click();
  await page.waitForTimeout(240);
  await shot(page, "screenshot-studio.png");
  await desktop.close();

  // 6) LOOKBOOK — four triptych posters in a magazine grid.
  const bookContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const book = await bookContext.newPage();
  watch(book);
  await book.goto(preview.url, { waitUntil: "domcontentloaded" });
  await book.getByRole("button", { name: "LOOKBOOK", exact: true }).click();
  await book.waitForSelector(".jr-lookbook-card img");
  await book.waitForFunction(() => [...document.querySelectorAll(".jr-lookbook-card img")].every((image) => image.complete && image.naturalWidth > 0));
  await book.waitForTimeout(420);
  await shot(book, "screenshot-lookbook.png", true);
  await bookContext.close();

  // 7) Mobile 390 × 844 — the complete runway re-composed for a phone.
  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const mobile = await mobileContext.newPage();
  watch(mobile);
  await mobile.goto(preview.url, { waitUntil: "domcontentloaded" });
  await loaded(mobile);
  await mobile.waitForTimeout(420);
  await shot(mobile, "screenshot-mobile.png");
  await mobileContext.close();

  if (errors.length) {
    console.error("Browser errors:", errors);
    process.exitCode = 1;
  } else {
    console.log("All JACKY RUNWAY screenshots captured with zero browser errors.");
  }
} finally {
  await browser.close();
  await preview.close();
}
