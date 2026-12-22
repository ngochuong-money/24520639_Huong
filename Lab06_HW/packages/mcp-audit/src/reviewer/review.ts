import { readFile, writeFile, lstat } from "node:fs/promises";
import path from "node:path";
import { reviewEvidenceSchema } from "./review.schemas.js";
import { generateReview } from "./gemini.js";
import { compareEvidence } from "./compare-evidence.js";

async function readEvidence(file: string) {
  const info = await lstat(file);
  if (!info.isFile() || info.isSymbolicLink() || info.size > 1024 * 1024) throw new Error("Invalid evidence artifact");
  return reviewEvidenceSchema.parse(JSON.parse(await readFile(file,"utf8")));
}
async function main() {
  const directory = path.resolve(process.env.REVIEW_OUTPUT_DIR ?? "artifacts/pr-review");
  const evidence = await readEvidence(path.join(directory,"evidence.json"));
  if (process.env.REVIEW_COMMIT && process.env.REVIEW_COMMIT !== evidence.commit) throw new Error("Unexpected evidence commit");
  const baseline = await readEvidence(path.join(directory,"baseline.json")).catch(() => undefined);
  if (baseline && process.env.REVIEW_BASE_COMMIT && baseline.commit !== process.env.REVIEW_BASE_COMMIT) throw new Error("Unexpected baseline commit");
  const comparisons = compareEvidence(evidence, baseline);
  const observations = evidence.routes.map(route => "- " + route.route + ": " + route.accessibilityViolations.length + " accessibility rule violations, " + route.consoleErrorCount + " console errors, " + route.failedRequestCount + " failed requests; LCP " + (route.performance.lcpMs ?? "NOT MEASURED") + ", CLS " + (route.performance.cls ?? "NOT MEASURED") + ", INP NOT MEASURED");
  const ai = await generateReview(evidence).catch(() => "Gemini review unavailable. See measured observations below.");
  const report = ["# S3T Pulse � Automated QA Review", "Commit: " + evidence.commit, "## Observations", ...observations, "Unavailable routes: " + evidence.unavailable.length, "## Baseline comparison", ...comparisons.map(item => "- " + item), "## Gemini analysis", ai.slice(0,16000).replace(/@/g,"@").replace(/<[^>]+>/g,""), "Human maintainer approval is required before merging."].join("\n\n");
  await writeFile(path.join(directory,"review.md"),report);
}
main().catch(() => { console.error("PR review generation failed"); process.exitCode=1; });
