import {
  test,
  expect,
} from "@playwright/test";

test("website works without WebMCP", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(
      document,
      "modelContext",
      {
        configurable: true,
        value: undefined,
      },
    );

    Object.defineProperty(
      navigator,
      "modelContext",
      {
        configurable: true,
        value: undefined,
      },
    );
  });

  const errors: string[] = [];

  page.on("pageerror", error => {
    errors.push(error.message);
  });

  await page.goto("/");

  await expect(
    page.getByRole("heading", {
      name: "Platform overview",
    }),
  ).toBeVisible();

  await page.goto("/football");

  await expect(
    page.getByRole("heading", {
      name: "Man Dan FC Crisis Tracker",
    }),
  ).toBeVisible();

  expect(errors).toEqual([]);
});

test("WebMCP discovery is available", async ({
  request,
}) => {
  const response = await request.get(
    "/llms.txt",
  );

  expect(response.ok()).toBe(true);

  const content = await response.text();

  expect(content).toContain(
    "searchEvidenceClips",
  );

  expect(content).toContain(
    "draftCommunityAppeal",
  );

  expect(content).toContain(
    "explicit consent",
  );
});
