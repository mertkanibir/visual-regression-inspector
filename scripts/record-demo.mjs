import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

// Record the sample separately so the walkthrough never shows simulated errors,
// test uploads or the viewport changes made by the regression checks.
export async function recordDemo(browser, base, viewport) {
  const dir = await mkdtemp(path.join(tmpdir(), "prism-motion-"));
  const page = await browser.newPage({
    viewport,
    recordVideo: { dir, size: viewport },
  });
  const video = page.video();
  const pause = (duration = 700) => page.waitForTimeout(duration);
  async function drag(locator, ...points) {
    const box = await locator.boundingBox();
    const move = (x, steps = 1) =>
      page.mouse.move(box.x + box.width * x, box.y + box.height / 2, { steps });
    await move(points[0]);
    await page.mouse.down();
    for (const point of points.slice(1)) await move(point, 40);
    await page.mouse.up();
  }
  try {
    await page.goto(base);
    const swipe = page.getByRole("slider", { name: "Comparison divider" });
    await swipe.waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((image) => image.decode()));
    });
    await pause(1100);
    await drag(swipe, 0.5, 0.92, 0.07, 0.5);
    await pause();
    for (const name of ["Side by side", "Difference", "Overlay"]) {
      await page.getByRole("tab", { name, exact: true }).click();
      await pause(950);
    }
    await drag(page.getByRole("slider", { name: "Candidate opacity" }), 0.5, 0.9, 0.08);
    await pause();
    await page.getByRole("tab", { name: "Swipe" }).click();
    const chart = page.locator(".chart-bars");
    const rect = await chart.boundingBox();
    await page.mouse.move(rect.x, rect.y + rect.height / 2);
    await page.mouse.move(rect.x + rect.width * 0.75, rect.y + rect.height / 2, { steps: 50 });
    await pause(450);
    await page.mouse.down();
    await page.mouse.up();
    await page.mouse.move(0, 0);
    await pause();
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await drag(page.getByRole("slider", { name: "Preview allowed change" }), 0.005, 0.42);
    await pause(950);
    await page.getByRole("button", { name: "Reset tolerance preview" }).click();
    await page.mouse.move(0, 0);
    await pause(950);
  } finally {
    await page.context().close();
    await video.saveAs("docs/motion-demo.webm");
    await rm(dir, { recursive: true, force: true });
  }
}
