import assert from "node:assert/strict";
import { appendFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { chromium } from "playwright-core";

const { SITE_URL, GITHUB_SHA, GITHUB_STEP_SUMMARY } = process.env;
const url = new URL(SITE_URL);
assert.equal(url.protocol, "https:");
assert.match(GITHUB_SHA, /^[0-9a-f]{40}$/);
url.searchParams.set("rev", GITHUB_SHA);

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  // Allow time for the new deployment to reach the Pages CDN.
  let revision;
  for (let attempt = 1; attempt <= 24; attempt++) {
    try {
      const response = await page.goto(url.href, { timeout: 15000 });
      revision = await page.evaluate(() => document.querySelector('meta[name="pocket-revision"]')?.content);
      console.log(page.url(), response.status(), revision);
      if (response.status() === 200 && revision === GITHUB_SHA) break;
    } catch (error) {
      console.log(error.message);
    }
    if (attempt === 24) throw Error("The published editor did not return the expected revision");
    await wait(5000);
  }

  await page.waitForFunction(() => document.querySelector("#status")?.textContent === "Saved locally");
  const position = () => page.locator("#screen").getAttribute("data-pilot");
  const start = await position();
  await page.locator("#run").click();
  await page.keyboard.down("ArrowLeft");
  await page.waitForFunction(x => parseFloat(document.querySelector("#screen").dataset.pilot) < x, parseFloat(start));
  await page.keyboard.up("ArrowLeft");
  await page.locator("#pause").click();
  const end = await position();
  assert.ok(parseFloat(end) < parseFloat(start));
  await page.screenshot({ path: "live-editor.png" });
  const message = "Verified [" + revision + "](" + url.href + ") in Chrome. HTTP 200. ArrowLeft moved the player from (" + start + ") to (" + end + ").";
  console.log(message);
  await appendFile(GITHUB_STEP_SUMMARY, message + "\n");
} finally {
  await browser.close();
}
