import {
  test,
  before,
  after,
  beforeEach,
} from 'node:test';

import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import mongoose from 'mongoose';
import express from 'express';
import request from 'supertest';

import {
  MongoMemoryServer,
} from 'mongodb-memory-server';

import Message from '../models/Message.js';

import {
  createMessageRouter,
} from '../routes/messageRoutes.js';

import {
  createVerifyFirebaseToken,
} from '../middleware/verifyFirebaseToken.js';

const roomA = 'community-appeal-hub';
const roomB = 'hen-ho-nhung-khong-yeu';

const app = express();

let database;

const verifyToken = async (token) => {
  if (token !== 'valid-test-token') {
    throw new Error('Invalid token');
  }

  return {
    uid: 'firebase-user-001',
    name: 'Test User',
    email: 'test@example.com',
  };
};

app.use(express.json());

app.use(
  '/api/v2/rooms',
  createMessageRouter(
    createVerifyFirebaseToken(verifyToken)
  )
);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Unexpected server error',
    },
  });
});

before(async () => {
  let binary;
  if (process.platform === 'win32') {
    const directory = join(process.env.ProgramFiles || 'C:\\Program Files', 'MongoDB', 'Server');
    if (existsSync(directory)) {
      const versions = readdirSync(directory).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
      const systemBinary = versions.map(version => join(directory, version, 'bin', 'mongod.exe')).find(existsSync);
      if (systemBinary) {
        const version = execFileSync(systemBinary, ['--version'], { encoding: 'utf8', windowsHide: true }).match(/db version v([\d.]+)/)?.[1];
        binary = { systemBinary, version };
      }
    }
  }
  database = await MongoMemoryServer.create({ binary });

  await mongoose.connect(database.getUri());
  await Message.init();
});

beforeEach(async () => {
  await Message.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

function sendMessage(
  roomId,
  body,
  token = 'valid-test-token'
) {
  return request(app)
    .post(`/api/v2/rooms/${roomId}/messages`)
    .set('Authorization', `Bearer ${token}`)
    .send(body);
}

function getMessages(roomId, query = {}) {
  return request(app)
    .get(`/api/v2/rooms/${roomId}/messages`)
    .set(
      'Authorization',
      'Bearer valid-test-token'
    )
    .query(query);
}

test('rejects missing authentication', async () => {
  const response = await request(app)
    .get(`/api/v2/rooms/${roomA}/messages`);

  assert.equal(response.status, 401);
});

test('rejects invalid token', async () => {
  const response = await sendMessage(
    roomA,
    { messageContent: 'Hello' },
    'invalid-token'
  );

  assert.equal(response.status, 401);
});

test('persists authenticated messages', async () => {
  const response = await sendMessage(
    roomA,
    { messageContent: 'Hello community' }
  );

  assert.equal(response.status, 201);

  const message = await Message.findById(
    response.body.data._id
  );

  assert.equal(
    message.authorId,
    'firebase-user-001'
  );

  assert.equal(
    message.messageContent,
    'Hello community'
  );
});

test('rejects forged author identity', async () => {
  const response = await sendMessage(roomA, {
    messageContent: 'Forged message',
    authorId: 'another-user',
    authorName: 'Administrator',
    role: 'admin',
  });

  assert.equal(response.status, 400);

  assert.equal(
    await Message.countDocuments(),
    0
  );
});

test('rejects empty messages', async () => {
  const response = await sendMessage(roomA, {
    messageContent: '   ',
  });

  assert.equal(response.status, 400);
});

test('rejects oversized messages', async () => {
  const response = await sendMessage(roomA, {
    messageContent: 'a'.repeat(1001),
  });

  assert.equal(response.status, 400);
});

test('rejects unsupported rooms', async () => {
  const response = await sendMessage(
    'invalid-room',
    { messageContent: 'Hello' }
  );

  assert.equal(response.status, 404);
});

test('isolates messages by room', async () => {
  await sendMessage(roomA, {
    messageContent: 'Room A message',
  });

  await sendMessage(roomB, {
    messageContent: 'Room B message',
  });

  const response = await getMessages(roomA);

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);

  assert.equal(
    response.body.data[0].messageContent,
    'Room A message'
  );
});

test('returns persisted message history', async () => {
  await sendMessage(roomA, {
    messageContent: 'First message',
  });

  await sendMessage(roomA, {
    messageContent: 'Second message',
  });

  const response = await getMessages(roomA);

  assert.equal(response.body.data.length, 2);

  assert.equal(
    response.body.data[0].messageContent,
    'First message'
  );

  assert.equal(
    response.body.data[1].messageContent,
    'Second message'
  );
});

test('validates history limit', async () => {
  const response = await getMessages(
    roomA,
    { limit: 101 }
  );

  assert.equal(response.status, 400);
});

test('returns the requested number of messages', async () => {
  await sendMessage(roomA, {
    messageContent: 'First',
  });

  await sendMessage(roomA, {
    messageContent: 'Second',
  });

  const response = await getMessages(
    roomA,
    { limit: 1 }
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);

  assert.equal(
    response.body.data[0].messageContent,
    'Second'
  );
});

test('trims message content', async () => {
  const response = await sendMessage(roomA, {
    messageContent: '  Hello  ',
  });

  assert.equal(response.status, 201);

  assert.equal(
    response.body.data.messageContent,
    'Hello'
  );
});
