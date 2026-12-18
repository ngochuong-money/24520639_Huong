import {
  test,
  expect,
} from "@playwright/test";

test("football dashboard calculates losing streak", async ({
  page,
}) => {
  await page.route(
    "**/api/v2/football/dashboard",
    async route => {
      await route.fulfill({
        json: {
          matches: [
            {
              id: "00000000-0000-4000-8000-000000000001",
              season: "2026",
              opponent: "Test Team A",
              playedAt: "2026-12-01T12:00:00.000Z",
              status: "FINISHED",
              goalsFor: 0,
              goalsAgainst: 2,
              revision: 1,
            },
            {
              id: "00000000-0000-4000-8000-000000000002",
              season: "2026",
              opponent: "Test Team B",
              playedAt: "2026-12-02T12:00:00.000Z",
              status: "FINISHED",
              goalsFor: 1,
              goalsAgainst: 3,
              revision: 1,
            },
          ],
          standings: null,
        },
      });
    },
  );

  await page.goto("/football");

  const streak = page.locator("article").filter({
    has: page.getByRole("heading", {
      name: "Current losing streak",
    }),
  });

  await expect(streak.locator("strong"))
    .toHaveText("2");

  await expect(
    page.getByText("Insufficient standings data"),
  ).toBeVisible();

  await expect(
    page.getByRole("heading", {
      name: "Match results",
    }),
  ).toBeVisible();

  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({
      width,
      height: 900,
    });

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        window.innerWidth,
    );

    expect(overflow).toBe(false);
  }
});

test("guest cannot submit fan reactions", async ({
  page,
}) => {
  await page.route(
    "**/api/v2/football/dashboard",
    route => route.fulfill({
      json: {
        matches: [
          {
            id: "00000000-0000-4000-8000-000000000001",
            season: "2026",
            opponent: "Test Team",
            playedAt: "2026-12-01T12:00:00.000Z",
            status: "FINISHED",
            goalsFor: 0,
            goalsAgainst: 1,
            revision: 1,
          },
        ],
        standings: null,
      },
    }),
  );

  await page.route(
    "**/api/v2/posts*",
    route => route.fulfill({
      json: {
        posts: [],
        stories: [],
        viewer: [],
      },
    }),
  );

  await page.goto("/football/reactions");

  await expect(
    page.getByRole("link", {
      name: "Sign in to submit a fan reaction",
    }),
  ).toBeVisible();

  await expect(
    page.getByRole("button", {
      name: "Publish Story",
    }),
  ).toHaveCount(0);
});
