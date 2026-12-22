import {
  expect,
  test,
} from '@playwright/test';

import AxeBuilder from '@axe-core/playwright';

const routes = [
  '/',
  '/justice',
  '/justice/reels',
  '/justice/dossiers',
  '/football',
  '/football/standings',
  '/football/reactions',
  '/dossier/invalid',
  '/unknown-route',
];

for (const route of routes) {
  for (const theme of ['light', 'dark']) {
    test(`passes accessibility checks on ${route} - ${theme}`, async ({ page }) => {
      await page.addInitScript(value => localStorage.setItem('s3t-pulse-theme', value), theme);
      await page.goto(route);
      await expect(page.getByRole('main')).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

test('passes accessibility checks in light theme', async ({
  page,
}) => {
  await page.goto('/');

  await page.getByRole('button', {
    name: 'Dark theme',
  }).click();

  await expect(
    page.locator('html'),
  ).toHaveAttribute(
    'data-theme',
    'light',
  );

  const results = await new AxeBuilder({
    page,
  }).analyze();

  expect(results.violations).toEqual([]);
});

test('passes dialog accessibility checks', async ({
  page,
}) => {
  await page.goto('/');

  await page.getByRole('button', {
    name: 'Display preferences',
  }).click();

  await expect(
    page.getByRole('dialog'),
  ).toBeVisible();

  const results = await new AxeBuilder({
    page,
  }).analyze();

  expect(results.violations).toEqual([]);
});

test('provides visible keyboard focus', async ({
  page,
}) => {
  await page.goto('/');

  await page.keyboard.press('Tab');

  const skipLink = page.getByRole('link', {
    name: 'Skip to main content',
  });

  await expect(skipLink).toBeFocused();

  const outline = await skipLink.evaluate(
    (element) => {
      const style = getComputedStyle(element);

      return {
        width: parseFloat(style.outlineWidth),
        style: style.outlineStyle,
      };
    },
  );

  expect(outline.width).toBeGreaterThanOrEqual(2);

  expect(outline.style).not.toBe('none');
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
});

test('respects reduced-motion preferences', async ({
  page,
}) => {
  await page.emulateMedia({
    reducedMotion: 'reduce',
  });

  await page.goto('/');

  const scrollBehavior = await page.evaluate(
    () =>
      getComputedStyle(
        document.documentElement,
      ).scrollBehavior,
  );

  expect(scrollBehavior).toBe('auto');

  const button = page.getByRole('button', {
    name: 'Dark theme',
  });

  const duration = await button.evaluate(
    (element) =>
      parseFloat(
        getComputedStyle(element)
          .transitionDuration,
      ),
  );

  expect(duration).toBeLessThanOrEqual(0.001);
});
