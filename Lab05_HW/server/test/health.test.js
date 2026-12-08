import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../app.js';

test('GET /api/v2/health returns HTTP 200', async () => {
  const response = await request(app)
    .get('/api/v2/health');

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.status, 'ok');
});

test('Unknown endpoint returns HTTP 404', async () => {
  const response = await request(app)
    .get('/api/v2/unknown');

  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
  assert.equal(response.body.error.code, 'NOT_FOUND');
});

test('Malformed JSON returns a safe HTTP 400 error', async () => {
  const response = await request(app)
    .post('/api/v2/unknown')
    .set('Content-Type', 'application/json')
    .send('{"broken":');

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    success: false,
    error: { code: 'BAD_REQUEST', message: 'Invalid request' },
  });
});

test('Oversized JSON returns a safe HTTP 413 error', async () => {
  const response = await request(app)
    .post('/api/v2/unknown')
    .send({ content: 'x'.repeat(101 * 1024) });

  assert.equal(response.status, 413);
  assert.deepEqual(response.body, {
    success: false,
    error: {
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Request payload is too large',
    },
  });
});

test('Health response permits the configured client and hides framework headers', async () => {
  const origin = process.env.CLIENT_URL || 'http://localhost:5173';
  const response = await request(app)
    .get('/api/v2/health')
    .set('Origin', origin);

  assert.equal(response.headers['access-control-allow-origin'], origin);
  assert.equal(response.headers['x-powered-by'], undefined);
});
