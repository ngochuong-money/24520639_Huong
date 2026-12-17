import {
  expect,
  test,
} from '@playwright/test';

const widths = [375, 768, 1440];

const routes = [
  '/',
  '/justice',
  '/justice/reels',
  '/justice/dossiers',
  '/football',
  '/football/standings',
  '/football/reactions',
];

for (const width of widths) {
  test(`all feature routes fit ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width,
      height: 900,
    });

    for (const route of routes) {
      await page.goto(route);

      const dimensions = await page.evaluate(
        () => ({
          viewport:
            document.documentElement.clientWidth,

          content:
            document.documentElement.scrollWidth,
        }),
      );

      expect(
        dimensions.content,
        `Horizontal overflow on ${route} at ${width}px`,
      ).toBeLessThanOrEqual(
        dimensions.viewport,
      );
    }
  });

  test(`interactive targets meet 44px at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width,
      height: 900,
    });

    await page.goto('/');

    const targets = page.locator(
      'button:visible, a:visible, select:visible',
    );

    const count = await targets.count();

    for (let index = 0; index < count; index++) {
      const target = targets.nth(index);

      const box = await target.boundingBox();

      expect(box).not.toBeNull();

      if (!box) {
        throw new Error(
          'Interactive target has no bounding box',
        );
      }

      expect(box.width).toBeGreaterThanOrEqual(44);

      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });
}
