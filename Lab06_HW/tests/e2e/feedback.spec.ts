import {
  expect,
  test,
} from '@playwright/test';

test('displays an error and retries successfully', async ({
  page,
}) => {
  let shouldFail = true;

  await page.route(
    '**/api/v2/health',
    async (route) => {
      if (shouldFail) {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({
            message: 'Service unavailable',
          }),
        });

        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'ok',
          service: 's3t-pulse-api',
          timestamp: new Date().toISOString(),
        }),
      });
    },
  );

  await page.goto('/');

  await expect(
    page.getByRole('alert'),
  ).toContainText(
    'Unable to connect to the API.',
  );

  shouldFail = false;

  await page.getByRole('button', {
    name: 'Try again',
  }).click();

  await expect(
    page.getByText('API connected'),
  ).toBeVisible();
});

test('rejects malformed API responses', async ({
  page,
}) => {
  await page.route(
    '**/api/v2/health',
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'invalid',
        }),
      });
    },
  );

  await page.goto('/');

  await expect(
    page.getByRole('alert'),
  ).toBeVisible();
});

test('shows an accessible empty state', async ({
  page,
}) => {
  await page.route('**/api/v2/posts*', (route) =>
    route.fulfill({
      json: { posts: [], stories: [], viewer: [] },
    }),
  );

  await page.goto('/justice');

  await expect(
    page.getByRole('heading', {
      name: 'No evidence posts yet',
    }),
  ).toBeVisible();

  await expect(
    page.getByRole('heading', {
      name: 'No active Stories',
    }),
  ).toBeVisible();
});


test('shows loading and cancels the request when leaving overview', async ({ page }) => {
  let release = () => {};
  const pending = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/api/v2/health', async (route) => {
    await pending;
    await route.fulfill({
      json: { status: 'ok', service: 's3t-pulse-api', timestamp: new Date().toISOString() },
    });
  });
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('Connecting to API...');
  await page.getByRole('link', { name: 'Explore Justice Hub' }).click();
  await expect(page.getByRole('main')).toBeFocused();
  release();
  await expect(page.getByRole('heading', { name: 'Evidence Feed', exact: true })).toBeVisible();
  await expect(page.getByText('API connected')).toHaveCount(0);
  await page.goBack();
  await expect(page.getByText('API connected')).toBeVisible();
});
