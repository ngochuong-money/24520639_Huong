import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

import * as z from "zod/v4";

import {
  auditInputSchema,
} from "../schemas.js";

import {
  AuditError,
} from "../security/filesystem.js";

const viewports = {
  mobile: {
    width: 375,
    height: 812,
  },

  tablet: {
    width: 768,
    height: 1024,
  },

  desktop: {
    width: 1440,
    height: 900,
  },
};

type AuditInput = z.infer<
  typeof auditInputSchema
>;

export async function auditWcagRoute(
  baseUrl: string,
  input: AuditInput,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted();
  input = auditInputSchema.parse(input);
  const base = new URL(baseUrl);

  if (
    base.username || base.password ||
    !["http:", "https:"].includes(base.protocol) ||
    !["localhost", "127.0.0.1"].includes(
      base.hostname,
    )
  ) {
    throw new AuditError(
      "FORBIDDEN_ORIGIN",
      "Only configured local development origins are allowed",
    );
  }

  const target = new URL(
    input.route,
    base,
  );

  if (target.origin !== base.origin) {
    throw new AuditError(
      "FORBIDDEN_ORIGIN",
      "External navigation is prohibited",
    );
  }

  const browser = await chromium.launch({
    headless: true,
    timeout: 15_000,
  });

  const abort = () => { void browser.close().catch(() => undefined); };
  signal?.addEventListener("abort", abort, {once:true});
  try {
    signal?.throwIfAborted();
    const context = await browser.newContext({
      viewport: viewports[input.viewport],
      serviceWorkers: "block",
      acceptDownloads: false,
    });

    await context.route(
      "**/*",

      async route => {
        const url = new URL(
          route.request().url(),
        );

        if (url.origin === base.origin && ["GET", "HEAD", "OPTIONS"].includes(route.request().method())) {
          await route.continue();
        } else {
          await route.abort();
        }
      },
    );

    await context.routeWebSocket("**/*", socket => socket.close());
    const page = await context.newPage();

    page.setDefaultTimeout(15_000);

    const response = await page.goto(
      target.href,

      {
        waitUntil: "domcontentloaded",
        timeout: 15_000,
      },
    );

    if (
      !response?.ok() ||
      new URL(page.url()).origin !== base.origin
    ) {
      throw new AuditError(
        "ROUTE_UNAVAILABLE",
        "Unable to inspect requested route",
      );
    }

    await page.locator("main").first()
      .waitFor({
        state: "visible",
      });

    const results = await new AxeBuilder({
      page,
    })
      .withTags([
        "wcag2a",
        "wcag2aa",
        "wcag21a",
        "wcag21aa",
        "wcag22aa",
      ])
      .analyze();

    return {
      route: input.route,

      passed:
        results.violations.length === 0,

      incompleteChecks:
        results.incomplete.length,

      violations:
        results.violations.map(
          violation => ({
            id: violation.id,

            impact:
              violation.impact ?? null,

            description:
              violation.description,

            helpUrl: violation.helpUrl,

            targets: violation.nodes.map(
              node => JSON.stringify(node.target.map(target => typeof target === "string" ? target.replace(/\[[^\]]*\]|[.#][\w-]+/g, "[REDACTED]") : "[REDACTED]")),
            ),
          }),
        ),
    };
  } finally {
    signal?.removeEventListener("abort", abort);
    await browser.close();
  }
}
