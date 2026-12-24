import path from 'node:path';
import { test, expect } from '@playwright/test';

test('Sentry error boundary displays a safe recovery interface', async ({page}) => {
  await page.goto('/');
  const fixtureUrl = '/@fs/' + path.resolve('tests/fixtures/sentry/error-boundary.tsx').replaceAll('\\','/');
  await page.evaluate(async url => {
    const fixture = await import(url);
    fixture.mountBoundaryFixture();
  },fixtureUrl);
  const boundary = page.locator('#boundary-fixture');
  await expect(boundary.getByRole('heading',{name:'Something went wrong'})).toBeVisible();
  await expect(boundary.getByRole('button',{name:'Try again'})).toBeVisible();
  await expect(boundary).not.toContainText('synthetic private fixture detail');
});
