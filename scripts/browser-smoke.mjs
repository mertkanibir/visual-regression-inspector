import assert from "node:assert/strict";
import { mkdtemp, rm, mkdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright";
import { createApplication } from "../server/index.mjs";
import { recordDemo } from "./record-demo.mjs";

const dataDir = await mkdtemp(path.join(tmpdir(), "prism-browser-"));
const instance = await createApplication({ dataDir });
const server = instance.app.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const recordMotion = process.env.PRISM_RECORD_VIDEO === "1";
const output =
  process.env.CI || process.env.PRISM_UPDATE_DOCS === "1" ? "docs" : "playwright-report";
const desktop = { width: 1440, height: 960 };
const mobile = { width: 390, height: 844 };
const page = await browser.newPage({ viewport: desktop });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const button = (name) => page.getByRole("button", { name, exact: true });
const tab = (name) => page.getByRole("tab", { name, exact: true });
const slider = (name) => page.getByRole("slider", { name, exact: true });
const divider = slider("Comparison divider");
const zoom = page.getByRole("combobox", { name: "Image zoom" });
const waitForImages = async () => {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode()));
  });
};
const screenshot = async (name, fullPage = true) => {
  await waitForImages();
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: path.join(output, name + ".png"),
    fullPage,
    animations: "disabled",
  });
};
const checkWidth = async () => {
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    false,
    `Unexpected horizontal overflow at ${page.viewportSize().width}px`,
  );
};

try {
  if (recordMotion) await recordDemo(browser, base, desktop);
  await mkdir(output, { recursive: true });
  await page.goto(base);
  await page.getByRole("heading", { name: "Altura homepage" }).waitFor();
  await page.getByText("Local server", { exact: true }).waitFor();
  await waitForImages();
  assert.equal(instance.store.state.jobs.length, 0, "Opening the sample must leave history empty");
  await screenshot("screenshot", false);

  // Drag directly over the artboard. The range input also works with a keyboard.
  const box = await divider.boundingBox();
  const moveTo = (portion, steps = 1) =>
    page.mouse.move(box.x + box.width * portion, box.y + box.height / 2, { steps });
  await moveTo(0.5);
  await page.mouse.down();
  await moveTo(0.84, 5);
  assert.ok(Number(await divider.inputValue()) > 80);
  await moveTo(0.21, 5);
  await page.mouse.up();
  assert.ok(Number(await divider.inputValue()) < 25);
  await divider.press("End");
  assert.equal(await divider.inputValue(), "100");
  await button("Reset").click();
  assert.equal(await divider.inputValue(), "50");

  await tab("Side by side").click();
  await zoom.selectOption("150");
  const panels = page.locator(".canvas-scroll");
  assert.equal(await panels.count(), 2);
  const panel = await panels.first().boundingBox();
  const x = panel.x + panel.width / 2;
  const y = panel.y + panel.height / 2;
  const before = await panels.first().evaluate((element) => element.scrollLeft);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 45, y - 32, { steps: 5 });
  await page.mouse.up();
  await page.waitForFunction((previous) => {
    const [a, b] = document.querySelectorAll(".canvas-scroll");
    return a.scrollLeft > previous && a.scrollLeft === b.scrollLeft && a.scrollTop === b.scrollTop;
  }, before);
  await zoom.selectOption("fit");
  await tab("Side by side").focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await tab("Difference").getAttribute("aria-selected"), "true");
  await page.getByAltText(/Difference map/).waitFor();
  await page.locator(".percentage").click();
  await screenshot("difference-view", false);
  await tab("Overlay").click();
  await slider("Candidate opacity").fill("70");
  assert.equal(
    await page.locator(".blend-top").evaluate((el) => getComputedStyle(el).opacity),
    "0.7",
  );
  await button("Expand canvas").click();
  await page.getByRole("dialog").waitFor();
  await zoom.selectOption("150");
  assert.equal(await page.locator(".image-frame").evaluate((el) => el.clientWidth), 1920);
  await zoom.selectOption("fit");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.locator(".workbench .canvas-scroll").waitFor();
  assert.equal(await slider("Candidate opacity").inputValue(), "70");

  // Jump from a measured column into the swipe view, then simulate a threshold.
  const chart = slider("Inspect changes by horizontal position");
  await chart.focus();
  await chart.press("Home");
  await chart.press("ArrowRight");
  await page.locator(".highlight-column").waitFor();
  await chart.press("Enter");
  await divider.waitFor();
  assert.ok(Number(await divider.inputValue()) < 5);
  await button("Reset").click();
  await slider("Preview allowed change").fill("90");
  await page.getByText("Would pass at this tolerance.").waitFor();
  assert.equal(
    await page.locator(".review-heading .status-pill").textContent(),
    "Changes detected",
  );
  await button("Reset tolerance preview").click();
  assert.equal(instance.store.state.jobs.length, 0, "Inspecting a sample cannot persist a job");
  await button("Settings").click();
  await screenshot("capture-settings");
  await button("Close new comparison").click();

  const [response] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/api/jobs") && r.request().method() === "POST"),
    button("Run comparison").click(),
  ]);
  const submitted = await response.json();
  await page
    .locator(`[data-job-id="${submitted.id}"] .status-pill`)
    .filter({ hasText: "Changes detected" })
    .waitFor({ timeout: 60_000 });
  await waitForImages();
  const firstJob = instance.store.state.jobs[0];
  assert.ok(firstJob.result.changedPixels > 1000);
  assert.equal(
    firstJob.result.columns.reduce((sum, item) => sum + item, 0),
    firstJob.result.changedPixels,
  );
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download diff PNG" }).click(),
  ]);
  const source = path.join(dataDir, "artifacts", firstJob.id);
  assert.deepEqual(
    await readFile(await download.path()),
    await readFile(path.join(source, "diff.png")),
  );
  // A successful background poll must not erase an action failure before it can be read.
  await page.route("**/api/jobs/*/accept", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        error: "Test: baseline storage is temporarily unavailable.",
      }),
    }),
  );
  await page.getByRole("button", { name: "Accept candidate", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "Test: baseline storage" }).waitFor();
  await page.waitForResponse(
    (response) => response.url().endsWith("/api/jobs") && response.request().method() === "GET",
  );
  assert.equal(
    await page.getByRole("alert").filter({ hasText: "Test: baseline storage" }).count(),
    1,
  );
  await page.unroute("**/api/jobs/*/accept");
  await page.getByRole("button", { name: "Accept candidate", exact: true }).click();
  await page.getByRole("button", { name: "Baseline accepted", exact: true }).waitFor();
  await page.getByRole("button", { name: "Baselines", exact: false }).click();
  await button("Dismiss notification").click();
  await screenshot("saved-baselines");
  await page.getByRole("button", { name: "Use this baseline" }).click();
  await page.getByRole("button", { name: "Run comparison", exact: true }).click();
  await page
    .locator(".review-heading .status-pill")
    .filter({ hasText: "Within tolerance" })
    .waitFor({ timeout: 60_000 });
  assert.equal(instance.store.state.jobs[0].result.changedPixels, 0);
  await page.getByRole("button", { name: "Run history", exact: false }).click();
  assert.equal(await page.getByRole("row").count(), 3);
  await screenshot("run-history");
  await button("Changed").click();
  assert.equal(await page.getByRole("row").count(), 2);
  const query = page.getByRole("searchbox");
  await query.fill("no matching comparison");
  await page.getByText("No matching runs").waitFor();
  await button("Clear filters").click();
  assert.equal(await page.getByRole("row").count(), 3);
  await page.getByRole("button", { name: "New comparison" }).click();
  await page.getByRole("button", { name: "PNG files" }).click();
  await page.getByLabel("Comparison name").fill("Same PNG");
  const file = path.join(dataDir, "artifacts", firstJob.id, "candidate.png");
  const uploads = page.locator('input[type="file"]');
  await uploads.nth(0).setInputFiles(file);
  await uploads.nth(1).setInputFiles(file);
  const [uploadResponse] = await Promise.all([
    page.waitForResponse(
      (response) => response.url().endsWith("/api/jobs") && response.request().method() === "POST",
    ),
    page.getByRole("button", { name: "Run comparison", exact: true }).click(),
  ]);
  const uploaded = await uploadResponse.json();
  await page
    .locator(`[data-job-id="${uploaded.id}"] .review-heading .status-pill`)
    .filter({ hasText: "Within tolerance" })
    .waitFor({ timeout: 20_000 });
  assert.equal(instance.store.state.jobs[0].mode, "upload");
  assert.equal(instance.store.state.jobs[0].result.changedPixels, 0);
  const uploadMetadata = await page
    .locator(`[data-job-id="${uploaded.id}"] .review-heading p`)
    .textContent();
  assert.match(uploadMetadata, /Uploaded PNGs/);
  assert.doesNotMatch(uploadMetadata, /Chromium/);
  await page
    .getByAltText("Baseline uploaded PNG", { exact: true })
    .evaluate((image) => image.decode());
  await page
    .getByRole("button", { name: /Altura homepage/ })
    .last()
    .click();
  await button("Baseline accepted").waitFor();
  await page.getByRole("button", { name: "Run history" }).click();
  await button("Open demo").click();
  await page.setViewportSize(mobile);
  await checkWidth();
  await screenshot("mobile");
  for (const size of [
    mobile,
    { width: 320, height: 700 },
    { width: 1280, height: 720 },
    { width: 1366, height: 768 },
  ]) {
    await page.setViewportSize(size);
    await tab("Overlay").click();
    await zoom.selectOption("100");
    await checkWidth();
    const bounds = await slider("Candidate opacity").boundingBox();
    assert.ok(bounds.y + bounds.height <= size.height, "Overlay control must remain visible");
    await zoom.selectOption("fit");
    await tab("Swipe").click();
    await checkWidth();
  }
  assert.deepEqual(errors, []);
  console.log(
    `Browser story passed: real URL capture (${firstJob.result.changedPercent.toFixed(3)}% changed), swipe, chart navigation, tolerance preview, all 4 views, zoom, export, persistent action errors, baseline acceptance, zero-diff rerun, PNG upload, history, responsive controls, no page errors.`,
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
  await instance.close();
  await rm(dataDir, { recursive: true, force: true });
}
