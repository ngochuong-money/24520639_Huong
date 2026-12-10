import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';

import {
  createAppealRouter,
} from '../routes/appealRoutes.js';

const reelId = '507f1f77bcf86cd799439011';

const key =
  '550e8400-e29b-41d4-a716-446655440000';

const payload = {
  reelId,
  verifiedData:
    'Request an independent review of the evidence.',
};

function setup() {
  const calls = [];

  function authenticate(req, res, next) {
    if (
      req.get('Authorization') !==
      'Bearer valid-token'
    ) {
      return res.sendStatus(401);
    }

    req.user = { uid: 'verified-user' };
    next();
  }

  async function createDraft(input) {
    calls.push(input);

    return {
      created: true,
      draft: {
        _id: 'draft-001',
        status: 'DRAFT',
      },
    };
  }

  const app = express();

  app.use(express.json());

  app.use(
    '/api/v2/appeals',
    createAppealRouter(
      authenticate,
      createDraft
    )
  );

  return { app, calls };
}

test('rejects unauthenticated requests', async () => {
  const { app, calls } = setup();

  const response = await request(app)
    .post('/api/v2/appeals/drafts')
    .set('Idempotency-Key', key)
    .send(payload);

  assert.equal(response.status, 401);
  assert.equal(calls.length, 0);
});

test('rejects additional identity properties', async () => {
  const { app, calls } = setup();

  const response = await request(app)
    .post('/api/v2/appeals/drafts')
    .set('Authorization', 'Bearer valid-token')
    .set('Idempotency-Key', key)
    .send({
      ...payload,
      authorId: 'forged-user',
    });

  assert.equal(response.status, 400);
  assert.equal(calls.length, 0);
});

test('rejects malformed evidence identifiers', async () => {
  const { app, calls } = setup();

  const response = await request(app)
    .post('/api/v2/appeals/drafts')
    .set('Authorization', 'Bearer valid-token')
    .set('Idempotency-Key', key)
    .send({
      ...payload,
      reelId: 'invalid',
    });

  assert.equal(response.status, 400);
  assert.equal(calls.length, 0);
});

test('derives author identity from authentication', async () => {
  const { app, calls } = setup();

  const response = await request(app)
    .post('/api/v2/appeals/drafts')
    .set('Authorization', 'Bearer valid-token')
    .set('Idempotency-Key', key)
    .send(payload);

  assert.equal(response.status, 201);
  assert.equal(calls.length, 1);

  assert.equal(
    calls[0].authorId,
    'verified-user'
  );
});

test('rejects missing idempotency keys', async () => {
  const { app, calls } = setup();

  const response = await request(app)
    .post('/api/v2/appeals/drafts')
    .set('Authorization', 'Bearer valid-token')
    .send(payload);

  assert.equal(response.status, 400);
  assert.equal(calls.length, 0);
});
