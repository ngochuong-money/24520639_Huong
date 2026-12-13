import { expect, test } from "@playwright/test";

import { mockFeed } from "./fixtures";

const widths = [375, 768, 1440];

const routes = ["/", "/media", "/qa-agent", "/career"];

for (const width of widths) {
  for (const route of routes) {
    test(`${route} has no horizontal overflow at ${width}px`, async ({ page }) => {
      await mockFeed(page);

      await page.setViewportSize({ width, height: 900 });

      await page.goto(route);

      await expect(page.locator("main")).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );

      expect(overflow).toBe(false);
    });
  }
}
