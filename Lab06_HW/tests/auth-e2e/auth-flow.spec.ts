import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { z } from 'zod';
import { sessionUserSchema, auditLogsSchema } from '@s3t/shared';
import { createFirebaseAdminAuth } from '../../apps/api/src/config/firebase-admin.js';

const api = 'http://127.0.0.1:3001/api/v2';
const emulator = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const credentials = () => ({ email: `fixture-${randomUUID()}@example.test`, password: `Local-Only-${randomUUID()}!` });
const tokenSchema = z.object({ idToken: z.string(), localId: z.string() });
async function account(request: APIRequestContext) {
  const login = credentials();
  const response = await request.post(`${emulator}/accounts:signUp?key=demo-api-key`, { data: { ...login, returnSecureToken: true } });
  expect(response.ok()).toBe(true);
  const token = tokenSchema.parse(await response.json());
  const sessionResponse = await request.get(`${api}/auth/me`, { headers: { Authorization: `Bearer ${token.idToken}` } });
  expect(sessionResponse.ok()).toBe(true);
  return { ...login, ...token, session: sessionUserSchema.parse(await sessionResponse.json()) };
}
async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My profile', exact: true })).toBeVisible();
}

test('registers, signs out, signs in again and preserves the internal UUID', async ({ page }) => {
  const login = credentials();
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/register');
  await page.getByLabel('Email address').fill(login.email);
  await page.getByLabel('Password', { exact: true }).fill(login.password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My profile' })).toBeVisible();
  const internalId = await page.locator('dl dd').nth(1).textContent();
  expect(z.uuid().safeParse(internalId).success).toBe(true);
  await expect(page.locator('dl dd').nth(2)).toHaveText('USER');
  await page.reload();
  await expect(page.locator('dl dd').nth(1)).toHaveText(internalId || '');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL('/login');
  await signIn(page, login.email, login.password);
  await expect(page.locator('dl dd').nth(1)).toHaveText(internalId || '');
  await page.goto('/admin/audit');
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('validates registration fields and associates errors with inputs', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Email address').fill('invalid-email');
  await page.getByLabel('Password', { exact: true }).fill('short');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  for (const name of ['Email address', 'Password']) {
    const input = page.getByLabel(name, { exact: true });
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    const errorId = await input.getAttribute('aria-describedby');
    expect(errorId).toBeTruthy();
    await expect(page.locator(`[id="${errorId}"]`)).toHaveAttribute('role', 'alert');
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('enforces ADMIN grants and MODERATOR read access with real database roles', async ({ page, request }) => {
  const admin = await account(request);
  const target = await account(request);
  const member = await account(request);
  const ownerUrl = process.env.TEST_MIGRATION_DATABASE_URL;
  if (!ownerUrl || !new URL(ownerUrl).pathname.endsWith('_test')) throw new Error('Dedicated test owner URL required');
  const owner = new Client({ connectionString: ownerUrl });
  try {
    await owner.connect();
    await owner.query(`WITH granted AS (
      INSERT INTO user_roles (user_id,role_id) SELECT $1::uuid,id FROM roles WHERE name='ADMIN'
      ON CONFLICT DO NOTHING RETURNING user_id
    ) INSERT INTO moderation_audit_logs (actor_id,target_type,target_id,action,details)
      SELECT user_id,'USER',user_id::text,'BOOTSTRAP_ADMIN','Isolated emulator test fixture' FROM granted`, [admin.session.id]);
  } finally { await owner.end(); }
  await signIn(page, admin.email, admin.password);
  await page.getByRole('link', { name: 'Moderation audit', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Moderation audit log' })).toBeVisible();
  await page.getByLabel('Target user UUID').fill(target.session.id);
  await page.getByLabel('Role', { exact: true }).selectOption('MODERATOR');
  await page.getByRole('button', { name: 'Grant role', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Role granted successfully.');
  await page.getByRole('button', { name: 'Grant role', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('This role is already assigned.');
  const auditResponse = await request.get(`${api}/admin/audit`, { headers: { Authorization: `Bearer ${admin.idToken}` } });
  const logs = auditLogsSchema.parse(await auditResponse.json());
  expect(logs.filter(entry => entry.actorId === admin.session.id && entry.targetId === target.session.id && entry.action === 'ROLE_GRANTED')).toHaveLength(1);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.goto('/profile');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await signIn(page, target.email, target.password);
  await page.getByRole('link', { name: 'Moderation audit', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Recent activity' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Grant user role' })).toHaveCount(0);
  for (const idToken of [target.idToken, member.idToken]) {
    const denied = await request.post(`${api}/admin/users/${member.session.id}/roles`, { headers: { Authorization: `Bearer ${idToken}` }, data: { role: 'ADMIN' } });
    expect(denied.status()).toBe(403);
  }
  expect((await request.get(`${api}/admin/audit`, { headers: { Authorization: `Bearer ${member.idToken}` } })).status()).toBe(403);
});

test('rejects invalid, disabled and revoked sessions using Firebase Admin', async ({ request }) => {
  process.env.NODE_ENV = 'test';
  process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
  const firebase = createFirebaseAdminAuth({ projectId: 'demo-s3t-pulse', clientEmail: '', privateKey: '' });
  const disabled = await account(request);
  await firebase.updateUser(disabled.localId, { disabled: true });
  expect((await request.get(`${api}/auth/me`, { headers: { Authorization: `Bearer ${disabled.idToken}` } })).status()).toBe(401);
  const revoked = await account(request);
  await new Promise(resolve => setTimeout(resolve, 1200));
  await firebase.revokeRefreshTokens(revoked.localId);
  for (const idToken of ['invalid-token', revoked.idToken]) {
    expect((await request.get(`${api}/auth/me`, { headers: { Authorization: `Bearer ${idToken}` } })).status()).toBe(401);
  }
  expect((await request.get(`${api}/auth/me`)).status()).toBe(401);
});

for (const width of [375, 768, 1440]) {
  test(`auth forms fit ${width}px in both themes`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/login', '/register']) {
      await page.goto(path);
      await expect(page.getByLabel('Email address')).toBeVisible();
      for (const theme of ['dark', 'light']) {
        if (await page.locator('html').getAttribute('data-theme') !== theme) await page.getByRole('button', { name: 'Dark theme' }).click();
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      }
    }
  });
}
