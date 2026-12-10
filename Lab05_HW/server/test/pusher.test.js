import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';

import {
  createPusherRouter,
} from '../routes/pusherRoutes.js';

function authenticate(req, res, next) {
  if (
    req.get('Authorization') !==
    'Bearer valid-token'
  ) {
    return res.sendStatus(401);
  }

  req.user = { uid: 'test-user' };
  next();
}

const pusher = {
  authorizeChannel(socketId, channelName) {
    return {
      auth: `test:${socketId}:${channelName}`,
    };
  },
};

const app = express();

app.use(express.json());

app.use(
  '/api/v2/pusher',
  createPusherRouter(authenticate, () => pusher)
);

function authorize(channel, token = 'valid-token') {
  return request(app)
    .post('/api/v2/pusher/auth')
    .set('Authorization', `Bearer ${token}`)
    .send({
      socket_id: '123.456',
      channel_name: channel,
    });
}

test('authorizes a supported private room', async () => {
  const response = await authorize(
    'private-room-community-appeal-hub'
  );

  assert.equal(response.status, 200);
  assert.ok(response.body.auth);
});

test('rejects invalid authentication', async () => {
  const response = await authorize(
    'private-room-community-appeal-hub',
    'invalid-token'
  );

  assert.equal(response.status, 401);
});

test('rejects unsupported private channels', async () => {
  const response = await authorize(
    'private-room-unknown'
  );

  assert.equal(response.status, 403);
});

test('rejects invalid socket identifiers', async () => {
  const response = await request(app)
    .post('/api/v2/pusher/auth')
    .set('Authorization', 'Bearer valid-token')
    .send({
      socket_id: 'invalid',
      channel_name:
        'private-room-community-appeal-hub',
    });

  assert.equal(response.status, 400);
});
