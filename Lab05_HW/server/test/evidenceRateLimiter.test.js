import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';

import {
  createEvidenceRateLimiter,
} from '../middleware/evidenceRateLimiter.js';

test('allows 100 requests and rejects request 101', async () => {
  const app = express();

  app.use(createEvidenceRateLimiter());

  app.get('/telemetry', (req, res) => {
    res.json({ success: true });
  });

  app.get('/ban-timeline', (req, res) => {
    res.json({ success: true });
  });

  for (let i = 0; i < 100; i++) {
    const path =
      i % 2 === 0
        ? '/telemetry'
        : '/ban-timeline';

    const response = await request(app)
      .get(path);

    assert.equal(response.status, 200);
  }

  const response = await request(app)
    .get('/telemetry');

  assert.equal(response.status, 429);

  assert.equal(
    response.body.error.code,
    'RATE_LIMIT_EXCEEDED'
  );
});
