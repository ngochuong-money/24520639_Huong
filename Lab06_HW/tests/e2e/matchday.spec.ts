import {
  test,
  expect,
} from "@playwright/test";

test("matchday navigation remains responsive", async ({
  page,
}) => {
  const errors: string[] = [];

  page.on("pageerror", error => {
    errors.push(error.message);
  });

  await page.goto("/football");

  await expect(
    page.locator("main"),
  ).toBeVisible();

  for (let index = 0; index < 5; index++) {
    await page.getByRole("link", {
      name: "Standings",
      exact: true,
    }).click();

    await expect(page).toHaveURL(
      /\/football\/standings$/,
    );

    await page.getByRole("link", {
      name: "Crisis Tracker",
      exact: true,
    }).click();

    await expect(page).toHaveURL(
      /\/football$/,
    );

    await page.getByRole("button", {
      name: "Dark theme",
      exact: true,
    }).click();
  }

  expect(errors).toEqual([]);

  const overflow = await page.evaluate(() =>
    Math.max(
      0,
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
    ),
  );

  expect(overflow).toBe(0);
});
