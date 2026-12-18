import {
  expect,
  test,
} from '@playwright/test';

const routes = [
  {
    path: '/justice',
    heading: 'Evidence Feed',
    link: 'Evidence Feed',
  },
  {
    path: '/justice/reels',
    heading: 'Handcam POV Reels',
    link: 'Reels',
  },
  {
    path: '/justice/dossiers',
    heading: 'Evidence Dossiers',
    link: 'Dossiers',
  },
  {
    path: '/football',
    heading: 'Man Dan FC Crisis Tracker',
    link: 'Crisis Tracker',
  },
  {
    path: '/football/matches',
    heading: 'Match Results',
    link: 'Match results',
  },
  {
    path: '/football/standings',
    heading: 'League Standings',
    link: 'Standings',
  },
  {
    path: '/football/reactions',
    heading: 'Post-match Fan Reactions',
    link: 'Fan Reactions',
  },
];

for (const route of routes) {
  test(`navigates to ${route.path}`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: 1440,
      height: 900,
    });

    await page.goto('/');

    const navigation = page.getByRole(
      'navigation',
      {
        name: 'Main navigation',
      },
    );

    const link = navigation.getByRole(
      'link',
      {
        name: route.link,
        exact: true,
      },
    );

    await link.click();

    await expect(page).toHaveURL(route.path);

    await expect(
      page.getByRole('heading', {
        name: route.heading,
        exact: true,
      }),
    ).toBeVisible();

    await expect(link).toHaveAttribute(
      'aria-current',
      'page',
    );

    await page.reload();

    await expect(
      page.getByRole('heading', {
        name: route.heading,
        exact: true,
      }),
    ).toBeVisible();
  });
}

test('supports browser history', async ({
  page,
}) => {
  await page.goto('/');

  await page.getByRole('link', {
    name: 'Explore Justice Hub',
  }).click();

  await expect(page).toHaveURL('/justice');

  await page.goBack();

  await expect(page).toHaveURL('/');

  await page.goForward();

  await expect(page).toHaveURL('/justice');
});

test('validates dynamic dossier identifiers', async ({
  page,
}) => {
  await page.route(
    '**/api/v2/dossiers/507f1f77bcf86cd799439011',
    (route) => route.fulfill({
      status: 404,
      json: {
        success: false,
        error: { code: 'NOT_FOUND', message: 'Dossier not found' },
      },
    }),
  );

  await page.goto('/dossier/invalid');

  await expect(
    page.getByRole('alert'),
  ).toHaveText('Dossier not found.');

  await page.goto(
    '/dossier/507f1f77bcf86cd799439011',
  );

  await expect(
    page.getByRole('heading', {
      name: 'Dossier unavailable',
    }),
  ).toBeVisible();
});

test('opens and closes mobile navigation', async ({
  page,
}) => {
  await page.setViewportSize({
    width: 375,
    height: 812,
  });

  await page.goto('/');

  const trigger = page.getByRole('button', {
    name: 'Open navigation',
  });

  await trigger.click();

  const dialog = page.getByRole('dialog', {
    name: 'Navigation',
  });

  await expect(dialog).toBeVisible();

  await page.keyboard.press('Escape');

  await expect(dialog).not.toBeVisible();

  await expect(trigger).toBeFocused();

  await trigger.click();

  await dialog.getByRole('link', {
    name: 'Evidence Feed',
  }).click();

  await expect(page).toHaveURL('/justice');

  await expect(dialog).not.toBeVisible();
});

test('closes mobile navigation at desktop breakpoint', async ({
  page,
}) => {
  await page.setViewportSize({
    width: 375,
    height: 812,
  });

  await page.goto('/');

  await page.getByRole('button', {
    name: 'Open navigation',
  }).click();

  await expect(
    page.getByRole('dialog', {
      name: 'Navigation',
    }),
  ).toBeVisible();

  await page.setViewportSize({
    width: 1440,
    height: 900,
  });

  await expect(
    page.getByRole('dialog', {
      name: 'Navigation',
    }),
  ).not.toBeVisible();
});
