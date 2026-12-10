import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  publishMessage,
  startMessageChangeStream,
} from '../services/messageChangeStream.js';

const message = {
  _id: 'message-001',
  roomId: 'community-appeal-hub',
  authorId: 'user-001',
  authorName: 'Test User',
  messageContent: 'Hello',
  createdAt: new Date().toISOString(),
};

test('publishes to the correct private room', async () => {
  const events = [];

  const pusher = {
    async trigger(...args) {
      events.push(args);
    },
  };

  await publishMessage(message, pusher);

  assert.equal(events.length, 1);

  assert.equal(
    events[0][0],
    'private-room-community-appeal-hub'
  );

  assert.equal(events[0][1], 'new-message');

  assert.equal(
    events[0][2]._id,
    'message-001'
  );
});

test('does not publish unsupported rooms', async () => {
  const pusher = {
    async trigger() {
      assert.fail('Unexpected publish');
    },
  };

  const result = await publishMessage(
    {
      ...message,
      roomId: 'invalid-room',
    },
    pusher
  );

  assert.equal(result, false);
});

test('propagates publishing failures for recovery', async () => {
  const pusher = {
    async trigger() {
      throw new Error('Pusher unavailable');
    },
  };

  await assert.rejects(
    publishMessage(message, pusher),
    /Pusher unavailable/
  );
});

test('resumes from the last published token after a publish failure', { timeout: 5000 }, async (context) => {
  context.mock.method(console, 'info', () => {});
  context.mock.method(console, 'error', () => {});
  const watches = [];
  const published = [];
  let failed = false;
  let release;
  const idle = new Promise(resolve => { release = resolve; });
  const model = {
    db: { db: { admin: () => ({ command: async () => ({ operationTime: 'initial' }) }) } },
    collection: { watch(_pipeline, options) {
      watches.push(options);
      const wave = watches.length;
      const stream = (async function* () {
        if (wave === 1) yield { _id: 'token-1', fullDocument: { ...message, _id: 'one' } };
        yield { _id: 'token-2', fullDocument: { ...message, _id: 'two' } };
        await idle;
      })();
      stream.close = async () => { if (wave > 1) release(); };
      return stream;
    } },
  };
  const pusher = {
    async trigger(_channel, _event, payload) {
      if (payload._id === 'two' && !failed) {
        failed = true;
        throw new Error('Temporary publish failure');
      }
      published.push(payload._id);
    },
  };
  const stop = startMessageChangeStream({ model, pusher });
  try {
    const deadline = Date.now() + 3000;
    while (published.length < 2 && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    assert.deepEqual(published, ['one', 'two']);
    assert.deepEqual(watches[1], { resumeAfter: 'token-1' });
  } finally {
    await stop();
  }
});
