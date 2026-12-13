import baseline from "../docs/demo-baseline.png";
import candidate from "../docs/demo-candidate.png";
import diff from "../docs/demo-diff.png";
import report from "../docs/demo-report.json";
import { artifact, type Job } from "./types";

const images = { baseline, candidate, diff };
const root = `${window.location.origin}/demo/alpine`;

export const sampleInput = {
  name: "Altura homepage",
  mode: "url" as const,
  baselineUrl: `${root}/baseline`,
  candidateUrl: `${root}/candidate`,
  viewport: report.viewport,
  allowedPercent: report.allowedPercent,
};

// The sample is a read-only local capture. Never insert it in the run log.
export const sample: Job = {
  ...sampleInput,
  ...report,
  id: "sample",
  createdAt: "",
  status: "complete",
};

export function imageSource(job: Job, kind: keyof typeof images) {
  return job.id === sample.id ? images[kind] : artifact(job.id, kind);
}
