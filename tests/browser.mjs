import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
  headless: true,
});
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 820 },
    acceptDownloads: true,
  });
  page.on("requestfailed", (r) => console.error(r.url().slice(0, 200)));
  page.setDefaultTimeout(4000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  // Route only local build files. No network or persistent Chrome profile required.
  if (process.argv[2] === "bundle") {
    await page.route("https://studio.test/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path !== "/" && !/^\/assets\/[\w.-]+$/.test(path))
        return route.abort();
      return route.fulfill({
        path: resolve("dist", path === "/" ? "index.html" : path.slice(1)),
      });
    });
  }
  await page.goto(
    process.argv[2] === "bundle"
      ? "https://studio.test/"
      : process.argv[2] ||
          pathToFileURL(resolve("dist/PocketBlocks.html")).href,
  );
  const $ = (selector) => page.locator(selector);
  const click = (id) => $("#" + id).click();
  const pilot = async () =>
    (await $("#screen").getAttribute("data-pilot")).split(",").map(Number);
  const saved = () =>
    page.waitForFunction(
      () => document.querySelector("#status")?.textContent === "Saved locally",
    );
  await saved();
  assert.equal(await $("#name").inputValue(), "Star Catcher");
  await click("run");
  await page.keyboard.down("ArrowLeft");
  await page.waitForFunction(
    () => parseInt(document.querySelector("#screen").dataset.pilot) < 60,
  );
  await page.keyboard.up("ArrowLeft");
  await click("pause");
  const frozen = await pilot();
  await page.waitForTimeout(120);
  assert.deepEqual(await pilot(), frozen);
  await click("stop");
  await click("palette");
  await click("palette");
  await click("new");
  await page.getByText("Blank project", { exact: false }).click();
  await $("#name").fill("Test flight");
  await click("sprites");
  await page.getByRole("button", { name: "Cat", exact: true }).click();
  await $("#grid").click({ position: { x: 60, y: 10 } });
  await click("undo");
  await click("redo");
  await click("blocks");
  const top = $(".blocklyWorkspace > .blocklyBlockCanvas > .blocklyDraggable");
  const every = top.filter({ hasText: /every.frame/i }).first();
  const source = $(".blocklyFlyout .blocklyDraggable")
    .filter({ hasText: "D-pad" })
    .first();
  const s = await source.boundingBox(),
    t = await every.boundingBox();
  assert.ok(s && t);
  await page.mouse.move(s.x + 18, s.y + 15);
  await page.mouse.down();
  await page.mouse.move(t.x + 18, t.y + t.height + 10, { steps: 30 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.waitForTimeout(200);
  assert.match(await every.textContent(), /D-pad/);
  await click("run");
  await $("[data-key=Right]").click();
  await page.waitForFunction(
    () => parseInt(document.querySelector("#screen").dataset.pilot) > 60,
  );
  await click("stop");
  const speed = every.locator("text").filter({ hasText: /^2$/ }).first();
  await speed.click();
  await $(".blocklyHtmlInput").fill("5");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(250);
  assert.match(await every.textContent(), /5/);
  await click("run");
  await page.keyboard.press("ArrowUp");
  await page.waitForFunction(
    () => document.querySelector("#screen").dataset.pilot.split(",")[1] < 28,
  );
  assert.equal((28 - (await pilot())[1]) % 5, 0);
  await click("save");
  await saved();
  await page.reload();
  await saved();
  assert.equal(await $("#name").inputValue(), "Test flight");
  assert.match(await every.textContent(), /5/);
  const download = page.waitForEvent("download");
  await click("export");
  const file = await (await download).path();
  const data = JSON.parse(await readFile(file, "utf8"));
  assert.equal(data.art[0][0], 193);
  assert.deepEqual(data.stacks[1].code, [["tick"], ["steer", "D-pad", 5]]);
  await click("files");
  await page.getByText("Star Catcher", { exact: false }).last().click();
  assert.equal(await $("#name").inputValue(), "Star Catcher");
  await click("files");
  await $("#import").setInputFiles(file);
  await page.waitForFunction(
    () => document.querySelector("#name").value === "Test flight",
  );
  await click("new");
  await page.getByText("Blink", {exact:false}).first().click();
  await saved();
  assert.match(await $("#rgb").getAttribute("title"),/red/);
  await click("run");
  await page.waitForFunction(()=>document.querySelector("#rgb").title.includes("blue"));
  await click("stop");
  await click("chipTab");
  assert.match(await $("#cpp").textContent(), /counter == 2/);
  const exported = page.waitForEvent("download");
  await click("ino");
  const sketch = await readFile(await (await exported).path(), "utf8");
  assert.match(sketch,/void onStart/);
  assert.match(sketch,/#define PB_HANDHELD 0/);
  await page.reload();
  await saved();
  await click("chipTab");
  assert.match(await $("#cpp").textContent(),/frame % 15/);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: demo, pause, new project, art, Blockly drag and edit, virtual and keyboard input, IndexedDB reload, export, project switching, import",
  );
} catch (e) {
  console.error(errors);
  throw e;
} finally {
  await browser.close();
}
