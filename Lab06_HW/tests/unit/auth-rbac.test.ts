import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';

import { createApp } from '../../apps/api/src/app.js';

import type {
  AuthDependencies,
} from '../../apps/api/src/services/auth.types.js';

import type {
  Role,
} from '../../packages/shared/src/index.js';

const USER_ID =
  'a1ddca54-1ce0-48dd-a49e-ec1db0ab6692';

const TARGET_ID =
  'be2aecb7-162e-499e-a929-a81c4efc9072';

function createTestApp(roles: Role[] = ['USER']) {
  const dependencies: AuthDependencies = {
    verifyToken: vi.fn(async (token: string) => {
      if (token !== 'valid-test-token') {
        return null;
      }

      return {
        firebaseUid: 'test-firebase-uid',
        email: 'user@example.test',
      };
    }),

    resolveIdentity: vi.fn(async () => ({
      id: USER_ID,
      email: 'user@example.test',
      roles,
    })),

    getAuditLogs: vi.fn(async () => []),

    grantRole: vi.fn(async () => ({
      added: true,
    })),
  };

  const app = createApp({
    clientOrigin: 'http://127.0.0.1:5173',
    auth: dependencies,
  });

  return { app, dependencies };
}

describe('Authentication and RBAC', () => {
  it('rejects a missing Bearer token', async () => {
    const { app, dependencies } = createTestApp();

    const response = await request(app)
      .get('/api/v2/auth/me');

    expect(response.status).toBe(401);

    expect(
      dependencies.resolveIdentity,
    ).not.toHaveBeenCalled();
  });

  it('rejects an invalid token', async () => {
    const { app } = createTestApp();

    const response = await request(app)
      .get('/api/v2/auth/me')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(401);
  });

  it('returns the trusted internal identity', async () => {
    const { app } = createTestApp();

    const response = await request(app)
      .get('/api/v2/auth/me')
      .set('Authorization', 'Bearer valid-test-token');

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      id: USER_ID,
      email: 'user@example.test',
      roles: ['USER'],
    });
  });

  it('cannot elevate permissions through headers', async () => {
    const { app } = createTestApp();

    const response = await request(app)
      .get('/api/v2/admin/audit')
      .set('Authorization', 'Bearer valid-test-token')
      .set('X-Role', 'ADMIN');

    expect(response.status).toBe(403);
  });

  it('allows moderators to read audit logs', async () => {
    const { app } = createTestApp([
      'USER',
      'MODERATOR',
    ]);

    const response = await request(app)
      .get('/api/v2/admin/audit')
      .set('Authorization', 'Bearer valid-test-token');

    expect(response.status).toBe(200);
  });

  it('rejects role grants from moderators', async () => {
    const { app, dependencies } = createTestApp([
      'USER',
      'MODERATOR',
    ]);

    const response = await request(app)
      .post(`/api/v2/admin/users/${TARGET_ID}/roles`)
      .set('Authorization', 'Bearer valid-test-token')
      .send({
        role: 'ADMIN',
      });

    expect(response.status).toBe(403);

    expect(
      dependencies.grantRole,
    ).not.toHaveBeenCalled();
  });

  it('uses the authenticated actor for role grants', async () => {
    const { app, dependencies } = createTestApp([
      'USER',
      'ADMIN',
    ]);

    const response = await request(app)
      .post(`/api/v2/admin/users/${TARGET_ID}/roles`)
      .set('Authorization', 'Bearer valid-test-token')
      .send({
        role: 'MODERATOR',
      });

    expect(response.status).toBe(200);

    expect(
      dependencies.grantRole,
    ).toHaveBeenCalledWith(
      USER_ID,
      TARGET_ID,
      'MODERATOR',
    );
  });

  it('rejects forged actors in request bodies', async () => {
    const { app, dependencies } = createTestApp([
      'USER',
      'ADMIN',
    ]);

    const response = await request(app)
      .post(`/api/v2/admin/users/${TARGET_ID}/roles`)
      .set('Authorization', 'Bearer valid-test-token')
      .send({
        role: 'ADMIN',
        actorId: TARGET_ID,
      });

    expect(response.status).toBe(400);

    expect(
      dependencies.grantRole,
    ).not.toHaveBeenCalled();
  });

  it('rejects invalid role grants', async () => {
    const { app } = createTestApp([
      'USER',
      'ADMIN',
    ]);

    const response = await request(app)
      .post(`/api/v2/admin/users/${TARGET_ID}/roles`)
      .set('Authorization', 'Bearer valid-test-token')
      .send({
        role: 'SUPER_ADMIN',
      });

    expect(response.status).toBe(400);
  });
  it.each(['Basic token', 'Bearer', 'Bearer one two', 'Bearer  token'])('rejects malformed authorization: %s', async (authorization) => {
    const { app, dependencies } = createTestApp();
    const response = await request(app).get('/api/v2/auth/me').set('Authorization', authorization);
    expect(response.status).toBe(401);
    expect(dependencies.verifyToken).not.toHaveBeenCalled();
  });

  it('rejects a USER role grant before running the mutation', async () => {
    const { app, dependencies } = createTestApp();
    const response = await request(app).post(`/api/v2/admin/users/${TARGET_ID}/roles`)
      .set('Authorization', 'Bearer valid-test-token').send({ role: 'MODERATOR' });
    expect(response.status).toBe(403);
    expect(dependencies.grantRole).not.toHaveBeenCalled();
  });

  it('rejects malformed target IDs', async () => {
    const { app, dependencies } = createTestApp(['ADMIN']);
    const response = await request(app).post('/api/v2/admin/users/invalid/roles')
      .set('Authorization', 'Bearer valid-test-token').send({ role: 'MODERATOR' });
    expect(response.status).toBe(400);
    expect(dependencies.grantRole).not.toHaveBeenCalled();
  });

  it('returns 404 when the target does not exist', async () => {
    const { app, dependencies } = createTestApp(['ADMIN']);
    vi.mocked(dependencies.grantRole).mockResolvedValue(null);
    const response = await request(app).post(`/api/v2/admin/users/${TARGET_ID}/roles`)
      .set('Authorization', 'Bearer valid-test-token').send({ role: 'MODERATOR' });
    expect(response.status).toBe(404);
  });

  it('reports missing services without issuing a fake session', async () => {
    const app = createApp({ clientOrigin: 'http://127.0.0.1:5173' });
    const response = await request(app).get('/api/v2/auth/me');
    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('AUTH_UNAVAILABLE');
  });

  it('sanitizes unexpected provider failures', async () => {
    const { app, dependencies } = createTestApp();
    vi.mocked(dependencies.verifyToken).mockRejectedValue(new Error('private provider details'));
    const response = await request(app).get('/api/v2/auth/me')
      .set('Authorization', 'Bearer valid-test-token');
    expect(response.status).toBe(500);
    expect(JSON.stringify(response.body)).not.toContain('private provider details');
  });

  it('returns a sanitized 400 for malformed JSON', async () => {
    const { app, dependencies } = createTestApp(['ADMIN']);
    const response = await request(app).post(`/api/v2/admin/users/${TARGET_ID}/roles`)
      .set('Authorization', 'Bearer valid-test-token').set('Content-Type', 'application/json').send('{bad json');
    expect(response.status).toBe(400);
    expect(JSON.stringify(response.body)).not.toContain('{bad json');
    expect(dependencies.grantRole).not.toHaveBeenCalled();
  });

  it('bounds the role-management request body', async () => {
    const { app, dependencies } = createTestApp(['ADMIN']);
    const response = await request(app).post(`/api/v2/admin/users/${TARGET_ID}/roles`)
      .set('Authorization', 'Bearer valid-test-token').send({ role: 'A'.repeat(110000) });
    expect(response.status).toBe(413);
    expect(dependencies.grantRole).not.toHaveBeenCalled();
  });

});
