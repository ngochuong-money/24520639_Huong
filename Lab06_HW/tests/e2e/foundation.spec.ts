import { expect, test } from '@playwright/test';

test('renders the integrated application foundation', async ({
  page,
}) => {
  await page.goto('/');

  await expect(
    page.getByRole('heading', {
      name: 'S3T Pulse',
      exact: true,
    }),
  ).toBeVisible();

  await expect(
    page.getByRole('heading', {
      name: 'Justice Hub',
    }),
  ).toBeVisible();

  await expect(
    page.getByRole('heading', {
      name: 'Man Dan FC',
    }),
  ).toBeVisible();

  await expect(
    page.getByText('API connected'),
  ).toBeVisible();
});

test('renders an accessible not-found page', async ({
  page,
}) => {
  await page.goto('/unknown-route');

  await expect(
    page.getByRole('heading', {
      name: 'Page not found',
    }),
  ).toBeVisible();

  await page.getByRole('link', {
    name: 'Return to home',
  }).click();

  await expect(page).toHaveURL('/');
});

test('supports keyboard navigation', async ({
  page,
}) => {
  await page.goto('/');

  await page.keyboard.press('Tab');

  await expect(
    page.getByRole('link', {
      name: 'Skip to main content',
    }),
  ).toBeFocused();

  await page.keyboard.press('Enter');

  await expect(
    page.locator('#main-content'),
  ).toBeFocused();
});

for (const width of [375, 768, 1440]) {
  test(`has no horizontal overflow at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width,
      height: 900,
    });

    await page.goto('/');

    const hasOverflow = await page.evaluate(() => {
      return (
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
      );
    });

    expect(hasOverflow).toBe(false);
  });
}

test('has no browser application errors', async ({
  page,
}) => {
  const errors: string[] = [];

  page.on('pageerror', (error) => {
    errors.push(error.message);
  });

  page.on('console', (message) => {
    if (
      message.type() === 'error' ||
      message.type() === 'warning'
    ) {
      errors.push(message.text());
    }
  });

  await page.goto('/');

  await expect(
    page.getByText('API connected'),
  ).toBeVisible();

  expect(errors).toEqual([]);
});
