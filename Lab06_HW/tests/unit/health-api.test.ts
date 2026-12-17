import { describe, expect, it } from 'vitest';
import request from 'supertest';

import { createApp } from '../../apps/api/src/app.js';

import {
  healthResponseSchema,
} from '../../packages/shared/src/schemas/health.schema.js';

const app = createApp({
  clientOrigin: 'http://127.0.0.1:5173',
});

describe('Health API', () => {
  it('returns a valid health response', async () => {
    const response = await request(app)
      .get('/api/v2/health');

    expect(response.status).toBe(200);

    expect(
      healthResponseSchema.safeParse(response.body).success,
    ).toBe(true);
  });

  it('returns a structured 404 response', async () => {
    const response = await request(app)
      .get('/api/v2/unknown');

    expect(response.status).toBe(404);

    expect(response.body).toEqual({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });

  it('includes the nosniff security header', async () => {
    const response = await request(app)
      .get('/api/v2/health');

    expect(
      response.headers['x-content-type-options'],
    ).toBe('nosniff');
  });
});
