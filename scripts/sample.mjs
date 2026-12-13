import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { capturePair } from "../server/capture.mjs";
import { comparePngs } from "../server/compare.mjs";
import { createApplication } from "../server/index.mjs";

// Rebuild the read-only report without creating any user history or references.
const dataDir = await mkdtemp(path.join(tmpdir(), "prism-fixture-"));
const instance = await createApplication({ dataDir });
const server = instance.app.listen(0, "127.0.0.1");
await once(server, "listening");

try {
  const base = `http://127.0.0.1:${server.address().port}/demo/alpine`;
  const viewport = { width: 1280, height: 800 };
  const allowedPercent = 0.5;
  const start = performance.now();
  const [baseline, candidate] = await capturePair({
    baselineUrl: `${base}/baseline`,
    candidateUrl: `${base}/candidate`,
    viewport,
  });
  const { diff, ...result } = comparePngs(baseline, candidate, allowedPercent);
  const report = {
    viewport,
    allowedPercent,
    durationMs: Math.round(performance.now() - start),
    result,
  };
  await Promise.all([
    writeFile("docs/demo-baseline.png", baseline),
    writeFile("docs/demo-candidate.png", candidate),
    writeFile("docs/demo-diff.png", diff),
    writeFile("docs/demo-report.json", JSON.stringify(report, null, 2) + "\n"),
  ]);
  console.log(`Captured ${result.changedPixels} changed pixels.`);
} finally {
  await new Promise((resolve) => server.close(resolve));
  await instance.close();
  await rm(dataDir, { recursive: true, force: true });
}
