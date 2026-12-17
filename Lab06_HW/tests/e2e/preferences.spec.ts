import {
  expect,
  test,
} from '@playwright/test';

test('toggles and persists the theme', async ({
  page,
}) => {
  await page.goto('/');

  const toggle = page.getByRole('button', {
    name: 'Dark theme',
  });

  await expect(toggle).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await toggle.click();

  await expect(
    page.locator('html'),
  ).toHaveAttribute(
    'data-theme',
    'light',
  );

  await page.reload();

  await expect(
    page.locator('html'),
  ).toHaveAttribute(
    'data-theme',
    'light',
  );

  await toggle.click();

  await expect(
    page.locator('html'),
  ).toHaveAttribute(
    'data-theme',
    'dark',
  );
});

test('saves preferences through a native dialog', async ({
  page,
}) => {
  await page.goto('/');

  await page.getByRole('button', {
    name: 'Display preferences',
  }).click();

  const dialog = page.getByRole('dialog', {
    name: 'Display preferences',
  });

  await expect(dialog).toBeVisible();

  await dialog.getByLabel('Color theme')
    .selectOption('light');

  await dialog.getByRole('button', {
    name: 'Save preferences',
  }).click();

  await expect(dialog).not.toBeVisible();

  await expect(
    page.locator('html'),
  ).toHaveAttribute(
    'data-theme',
    'light',
  );
});

test('cancels unsaved preferences', async ({
  page,
}) => {
  await page.goto('/');

  await page.getByRole('button', {
    name: 'Display preferences',
  }).click();

  const dialog = page.getByRole('dialog', {
    name: 'Display preferences',
  });

  await dialog.getByLabel('Color theme')
    .selectOption('light');

  await dialog.getByRole('button', {
    name: 'Cancel',
    exact: true,
  }).click();

  await expect(
    page.locator('html'),
  ).toHaveAttribute(
    'data-theme',
    'dark',
  );
});

test('keeps keyboard focus inside the dialog', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Display preferences' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Display preferences' });
  await expect(dialog).toBeVisible();

  for (const key of ['Tab', 'Shift+Tab']) {
    for (let index = 0; index < 10; index++) {
      await page.keyboard.press(key);
      const focusContained = await page.evaluate(() => {
        // Chromium permits focus to visit its browser toolbar. While the
        // document has focus, native modal inertness must exclude the shell.
        return !document.hasFocus() || Boolean(
          document.querySelector('dialog[open]')?.contains(document.activeElement),
        );
      });
      expect(focusContained).toBe(true);
    }
  }

  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test('falls back safely for invalid stored themes', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('s3t-pulse-theme', 'invalid'));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Dark theme' })).toHaveAttribute('aria-pressed', 'true');
});

test('supports theme changes when storage is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage disabled', 'SecurityError'); },
    });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
