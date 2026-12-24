import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

interface VitalResult {
  name: string;
  value: number;
  rating: string;
  id: string;
}

test("collect actual browser web vitals", async ({ page }, testInfo) => {
  const latest = new Map<string, VitalResult>();
  await page.exposeFunction("recordVital", (metric: VitalResult) => {
    if (["LCP", "INP", "CLS"].includes(metric.name) && Number.isFinite(metric.value)) latest.set(metric.name, metric);
  });
  await page.addInitScript(() => {
    window.addEventListener("s3t:web-vital", event => {
      const report = window as Window & { recordVital?: (metric: VitalResult) => Promise<void> };
      void report.recordVital?.((event as CustomEvent<VitalResult>).detail);
    });
  });
  await page.goto("/");
  await expect(page.locator("main")).toBeVisible();
  const themeButton = page.getByRole("button", { name: "Dark theme", exact: true });
  await themeButton.click();
  await themeButton.click();
  await expect.poll(() => latest.has("INP"), { timeout: 5000 }).toBe(true).catch(() => undefined);
  // Navigate away to finalize page-lifecycle metrics, including zero observed layout shift.
  await page.goto("about:blank");
  await expect.poll(() => latest.has("LCP") && latest.has("CLS"), { timeout: 5000 }).toBe(true).catch(() => undefined);
  const report = { route: "/", LCP: latest.get("LCP") ?? null, INP: latest.get("INP") ?? null, CLS: latest.get("CLS") ?? null };
  const output = testInfo.outputPath("web-vitals.json");
  await mkdir(testInfo.outputDir, {recursive:true});
  await writeFile(output,JSON.stringify(report,null,2));
  await testInfo.attach("web-vitals",{path:output,contentType:"application/json"});
  console.table(report);
  expect(report.LCP).not.toBeNull();
  expect(report.INP).not.toBeNull();
  expect(report.CLS).not.toBeNull();
});
