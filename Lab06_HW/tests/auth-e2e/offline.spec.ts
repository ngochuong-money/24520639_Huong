import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

test('queued evidence survives reload and synchronizes once', async ({ page, context, request }) => {
  const email = 'offline-' + randomUUID() + '@example.test';
  const password = 'Local-Only-' + randomUUID() + '!';
  const registration = await request.post('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key', {
    data: { email, password, returnSecureToken: true },
  });
  expect(registration.ok()).toBe(true);
  const token = z.object({ idToken: z.string() }).parse(await registration.json());
  const identity = await request.get('http://127.0.0.1:3001/api/v2/auth/me', { headers: { Authorization: 'Bearer ' + token.idToken } });
  expect(identity.ok()).toBe(true);
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My profile', exact: true })).toBeVisible();

  const posts: { id: string; author: string; text: string; mediaIds: string[]; likeCount: number; verifyCount: number; revision: number; createdAt: string; clientRequestId: string }[] = [];
  const ids = new Set<string>();
  let complete!: () => void;
  const gate = new Promise<void>(resolve => { complete = resolve; });

  await page.route('**/api/v2/posts**', async route => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ json: { posts, stories: [], viewer: [] } });
      return;
    }
    const payload = z.object({ clientRequestId: z.uuid(), text: z.string(), mediaIds: z.array(z.uuid()) }).parse(route.request().postDataJSON());
    ids.add(payload.clientRequestId);
    await gate;
    const post = { ...payload, id: '507f1f77bcf86cd799439011', author: 'Community member', likeCount: 0, verifyCount: 0, revision: 1, createdAt: new Date().toISOString() };
    if (!posts.length) posts.push(post);
    await route.fulfill({ status: 201, json: { post, viewer: { postId: post.id, revision: 1, liked: false, verified: false } } }).catch(() => undefined);
  });

  await page.goto('/justice');
  await expect(page.getByRole('heading', { name: 'Submit evidence', exact: true })).toBeVisible();
  await context.setOffline(true);
  await page.getByLabel('Evidence description').fill('Offline evidence fixture');
  await page.getByRole('button', { name: 'Publish post', exact: true }).click();
  await expect(page.getByText('Pending Sync', { exact: true })).toBeVisible();

  await context.setOffline(false);
  await page.reload();
  await expect(page.getByText('Offline evidence fixture', { exact: true })).toBeVisible();
  complete();
  await expect(page.getByText('Offline evidence fixture', { exact: true })).toHaveCount(1);
  await expect(page.getByText('Pending Sync', { exact: true })).toHaveCount(0);
  expect(ids.size).toBe(1);
});
