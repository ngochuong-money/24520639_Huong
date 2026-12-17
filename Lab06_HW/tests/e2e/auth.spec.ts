import {
  expect,
  test,
} from '@playwright/test';

for (const route of [
  '/profile',
  '/admin/audit',
]) {
  test(
    `blocks unauthenticated access to ${route}`,
    async ({ page }) => {
      await page.goto(route);

      await expect(
        page.getByRole('heading', {
          name: /^(Sign in|Authentication unavailable)$/,
        }),
      ).toBeVisible();

      await expect(
        page.getByRole('heading', {
          name: 'My profile',
          exact: true,
        }),
      ).not.toBeVisible();

      await expect(
        page.getByRole('heading', {
          name: 'Moderation audit log',
          exact: true,
        }),
      ).not.toBeVisible();
    },
  );
}
