/// <reference lib="dom" />
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

import {
  mkdir,
  writeFile,
} from "node:fs/promises";

import path from "node:path";

import {
  reviewEvidenceSchema,
  type ReviewEvidence,
} from "./review.schemas.js";

const baseUrl =
  process.env.PREVIEW_URL ??
  "http://127.0.0.1:4173";

const previewOrigin = new URL(baseUrl);
if (!["127.0.0.1","localhost"].includes(previewOrigin.hostname) || previewOrigin.username || previewOrigin.password) throw new Error("Invalid preview origin");
const routes = [
  "/",
  "/justice",
  "/justice/reels",
  "/justice/dossiers",
  "/football",
  "/football/standings",
  "/football/reactions",
] as const;

const outputDir = path.resolve(
  process.env.REVIEW_OUTPUT_DIR ?? "artifacts/pr-review",
);

async function main() {
  await mkdir(outputDir, {
    recursive: true,
  });

  const evidence: ReviewEvidence = {
    commit: process.env.REVIEW_COMMIT ?? "",
    routes: [],
    unavailable: [],
  };

  const browser = await chromium.launch({
    headless: true,
  });

  try {
    for (const route of routes) {
      const context = await browser.newContext({
        viewport: {
          width: 1440,
          height: 900,
        },

        serviceWorkers: "block",
      });

      try {
        await context.route("**/*", async request => { if (new URL(request.request().url()).origin === previewOrigin.origin && ["GET","HEAD","OPTIONS"].includes(request.request().method())) await request.continue(); else await request.abort(); });
        await context.routeWebSocket("**/*", socket => socket.close());
        const page = await context.newPage();

        let consoleErrorCount = 0;
        let failedRequestCount = 0;

        page.on("console", message => {
          if (message.type() === "error") {
            consoleErrorCount++;
          }
        });

        page.on("pageerror", () => {
          consoleErrorCount++;
        });

        page.on("requestfailed", () => {
          failedRequestCount++;
        });

        page.on("response", response => {
          if (response.status() >= 400) {
            failedRequestCount++;
          }
        });

        const cdp = await context.newCDPSession(
          page,
        );

        await cdp.send("Performance.enable");

        await page.addInitScript(() => {
          const metrics = {
            lcp: null as number | null,
            cls: null as number | null,
          };

          Object.defineProperty(
            window,
            "__qaMetrics",
            { value: metrics },
          );

          try {
            new PerformanceObserver(list => {
              for (const entry of list.getEntries()) {
                metrics.lcp = entry.startTime;
              }
            }).observe({
              type: "largest-contentful-paint",
              buffered: true,
            });
          } catch {
            // Unsupported metric.
          }

          try {
            let start = -1, previous = -1, sessionValue = 0;
            new PerformanceObserver(list => {
              for (const entry of list.getEntries()) {
                const shift = entry as PerformanceEntry & {
                  value: number;
                  hadRecentInput: boolean;
                };

                if (!shift.hadRecentInput) {
                  if (start < 0 || entry.startTime - previous > 1000 || entry.startTime - start > 5000) { start = entry.startTime; sessionValue = 0; }
                  previous = entry.startTime; sessionValue += shift.value; metrics.cls = Math.max(metrics.cls ?? 0, sessionValue);
                }
              }
            }).observe({
              type: "layout-shift",
              buffered: true,
            });
          } catch {
            // Unsupported metric.
          }
        });

        await cdp.send("Tracing.start", {
          categories:
            "devtools.timeline,loading,blink.user_timing",

          transferMode: "ReturnAsStream",
        });

        const response = await page.goto(
          new URL(route, baseUrl).href,

          {
            waitUntil: "domcontentloaded",
            timeout: 30_000,
          },
        );

        if (!response?.ok()) {
          throw new Error("Preview route unavailable");
        }

        await page.locator("main").first()
          .waitFor({
            state: "visible",
            timeout: 15000,
          });

        await page.evaluate(
          () => document.fonts.ready,
        );

        const traceComplete = new Promise<string>(
          (resolve, reject) => {
            const timer = setTimeout(
              () => reject(
                new Error("Trace timeout"),
              ),
              15000,
            );

            cdp.once(
              "Tracing.tracingComplete",
              event => {
                clearTimeout(timer);

                if (!event.stream) {
                  reject(
                    new Error("Trace unavailable"),
                  );

                  return;
                }

                resolve(event.stream);
              },
            );
          },
        );

        await cdp.send("Tracing.end");

        const stream = await traceComplete;

        const chunks: Buffer[] = [];

        let totalBytes = 0;

        try {
          while (true) {
            const result = await cdp.send(
              "IO.read",
              {
                handle: stream,
                size: 65536,
              },
            );

            const chunk = Buffer.from(
              result.data,
              result.base64Encoded
                ? "base64"
                : "utf8",
            );

            totalBytes += chunk.length;

            if (totalBytes > 20 * 1024 * 1024) {
              throw new Error("Trace size exceeded");
            }

            chunks.push(chunk);

            if (result.eof) break;
          }
        } finally {
          await cdp.send("IO.close", {
            handle: stream,
          });
        }

        const traceFile =
          `${route.replaceAll("/", "-") || "home"}-trace.json`;

        await writeFile(
          path.join(outputDir, traceFile),
          Buffer.concat(chunks),
        );

        const accessibility =
          await new AxeBuilder({ page })
            .withTags([
              "wcag2a",
              "wcag2aa",
              "wcag21a",
              "wcag21aa",
              "wcag22aa",
            ])
            .analyze();

        const snapshot = await page
          .locator("body")
          .ariaSnapshot();

        const metrics = await page.evaluate(() => {
          const current = window as Window & {
            __qaMetrics?: {
              lcp: number | null;
              cls: number | null;
            };
          };

          return {
            lcpMs:
              current.__qaMetrics?.lcp ?? null,

            cls:
              current.__qaMetrics?.cls ?? null,

            horizontalOverflow: Math.max(
              0,
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
            ),
          };
        });

        evidence.routes.push({
          route,

          accessibilityViolations:
            accessibility.violations.map(item => ({
              id: item.id,
              impact: item.impact ?? null,
              count: item.nodes.length,
            })),

          accessibilitySnapshot:
            snapshot.replace(/(?:Bearer\s+[\w.+/=-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+|AIza[\w-]{20,})/g,"[REDACTED]").slice(0, 20000),

          consoleErrorCount,
          failedRequestCount,

          horizontalOverflow:
            metrics.horizontalOverflow,

          performance: {
            lcpMs: metrics.lcpMs,
            cls: metrics.cls,

            inpMs: null,

            traceFile,
          },
        });
      } catch {
        evidence.unavailable.push(
          `Browser QA unavailable: ${route}`,
        );
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  const validated =
    reviewEvidenceSchema.parse(evidence);

  await writeFile(
    path.join(outputDir, "evidence.json"),

    JSON.stringify(
      validated,
      null,
      2,
    ),
  );
}

main().catch(() => {
  console.error("Evidence collection failed");
  process.exitCode = 1;
});
