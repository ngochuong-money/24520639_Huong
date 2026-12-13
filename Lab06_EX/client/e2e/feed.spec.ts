import { expect, test } from "@playwright/test";

import { mockFeed, testPost } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await mockFeed(page, [testPost]);
});

test("renders the integrated application", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("main")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Social Evidence Feed" })).toBeVisible();
});

test("renders evidence feed data once", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText(testPost.caption, { exact: true })).toHaveCount(1, { timeout: 15_000 });
});

test("opens the authentication dialog", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: /^sign in$/i }).click();

  await expect(page.getByRole("dialog")).toBeVisible();
});

test("closes the authentication dialog with Escape and restores focus", async ({ page }) => {
  await page.goto("/");

  const signIn = page.getByRole("button", { name: /^sign in$/i });

  await signIn.click();
  await expect(page.getByRole("dialog")).toBeVisible();

  await page.keyboard.press("Escape");

  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(signIn).toBeFocused();
});

test("navigates every route and shows 404 for unknown paths", async ({ page }) => {
  const routes = [
    ["/media", "Media Upload"],
    ["/qa-agent", "Developer QA Agent"],
    ["/career", "Career Readiness"],
    ["/does-not-exist", "404 — Page Not Found"],
  ] as const;

  for (const [path, heading] of routes) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }
});

test("lists all six career skill areas", async ({ page }) => {
  await page.goto("/career");

  await expect(page.getByRole("heading", { level: 2 }).filter({ hasNotText: "Engineering Responsibility" })).toHaveCount(6);
});

test("skip link moves keyboard focus to main content", async ({ page }) => {
  await page.goto("/");

  await page.keyboard.press("Tab");

  const skip = page.getByRole("link", { name: "Skip to main content" });

  await expect(skip).toBeFocused();

  await page.keyboard.press("Enter");

  await expect(page.locator("#main-content")).toBeFocused();
});
