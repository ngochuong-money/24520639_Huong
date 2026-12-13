import AxeBuilder from "@axe-core/playwright";

import { expect, test } from "@playwright/test";

import { WCAG_TAGS, mockFeed } from "./fixtures";

for (const route of ["/", "/media", "/qa-agent", "/career"]) {
  test(`${route} has no detected WCAG A/AA violations`, async ({ page }) => {
    await mockFeed(page);

    await page.goto(route);

    await expect(page.locator("main")).toBeVisible();

    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

    expect(results.violations).toEqual([]);
  });
}

test("authentication dialog has no detected WCAG A/AA violations", async ({ page }) => {
  await mockFeed(page);

  await page.goto("/");

  await page.getByRole("button", { name: /^sign in$/i }).click();

  await expect(page.getByRole("dialog")).toBeVisible();

  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

  expect(results.violations).toEqual([]);
});
