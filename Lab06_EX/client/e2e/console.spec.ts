import { expect, test } from "@playwright/test";

import { mockFeed } from "./fixtures";

test("application has no uncaught errors or critical React warnings", async ({ page }) => {
  const errors: string[] = [];

  page.on("pageerror", (error) => errors.push(error.message));

  page.on("console", (message) => {
    if (
      (message.type() === "warning" || message.type() === "error") &&
      /unique.*key|invalid hook|hydration|ReactDOM\.render/i.test(message.text())
    ) {
      errors.push(message.text());
    }
  });

  await mockFeed(page);

  await page.goto("/");

  await expect(page.locator("main")).toBeVisible();

  await page.getByRole("button", { name: /^sign in$/i }).click();
  await page.keyboard.press("Escape");

  for (const path of ["/media", "/qa-agent", "/career"]) {
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();
  }

  expect(errors).toEqual([]);
});
