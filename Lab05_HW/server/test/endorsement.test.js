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
import request from 'supertest';

import {
  MongoMemoryReplSet,
} from 'mongodb-memory-server';

import app from '../app.js';
import EvidenceReel from '../models/EvidenceReel.js';
import AppealSignature from '../models/AppealSignature.js';

import {
  endorseReel,
} from '../services/endorsementService.js';

let replicaSet;
let reelId;

const origin = 'http://localhost:5173';

before(async () => {
  process.env.CLIENT_URL = origin;
  process.env.VOTER_COOKIE_SECRET = 'test-cookie-secret';
  process.env.VOTER_HASH_SECRET = 'test-hash-secret';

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
  replicaSet = await MongoMemoryReplSet.create({
    binary,
    replSet: {
      count: 1,
      storageEngine: 'wiredTiger',
    },
  });

  await mongoose.connect(replicaSet.getUri());

  await Promise.all([
    EvidenceReel.init(),
    AppealSignature.init(),
  ]);
});

beforeEach(async () => {
  await AppealSignature.deleteMany({});
  await EvidenceReel.deleteMany({});

  const reel = await EvidenceReel.create({
    evidenceKey: 'endorsement-test',
    title: 'Simulated endorsement test',
    playerTag: 'Himass',
    stage: 'Day 1',
    sourceUrl: 'https://example.com/',
    verificationStatus: 'simulated',
    endorsements: 0,
  });

  reelId = reel._id.toString();
});

after(async () => {
  await mongoose.disconnect();
  await replicaSet?.stop();
});

async function createVoter() {
  const response = await request(app)
    .get('/api/v2/voter/session')
    .set('Origin', origin);

  assert.equal(response.status, 200);

  return response.headers['set-cookie'][0]
    .split(';')[0];
}

function endorse(cookie, method = 'patch') {
  const endpoint = method === 'post'
    ? 'signatures'
    : 'endorse';

  return request(app)[method](
    `/api/v2/reels/${reelId}/${endpoint}`
  )
    .set('Origin', origin)
    .set('Cookie', cookie)
    .send({});
}

test('increments the counter once', async () => {
  const cookie = await createVoter();
  const response = await endorse(cookie);

  assert.equal(response.status, 200);
  assert.equal(response.body.data.endorsements, 1);

  const count = await AppealSignature.countDocuments({
    reelId,
  });

  assert.equal(count, 1);
});

test('rejects duplicate endorsements across endpoints', async () => {
  const cookie = await createVoter();

  const first = await endorse(cookie);
  const second = await endorse(cookie, 'post');

  assert.equal(first.status, 200);
  assert.equal(second.status, 409);

  const reel = await EvidenceReel.findById(reelId);

  assert.equal(reel.endorsements, 1);
});

test('handles 20 concurrent distinct voters', async () => {
  const cookies = await Promise.all(
    Array.from({ length: 20 }, () => createVoter())
  );

  const responses = await Promise.all(
    cookies.map((cookie) => endorse(cookie))
  );

  assert.equal(
    responses.filter((r) => r.status === 200).length,
    20
  );

  const reel = await EvidenceReel.findById(reelId);
  const signatures = await AppealSignature.countDocuments({
    reelId,
  });

  assert.equal(reel.endorsements, 20);
  assert.equal(signatures, 20);
});

test('handles concurrent requests from one voter', async () => {
  const cookie = await createVoter();

  const responses = await Promise.all(
    Array.from({ length: 20 }, () => endorse(cookie))
  );

  assert.equal(
    responses.filter((r) => r.status === 200).length,
    1
  );

  assert.equal(
    responses.filter((r) => r.status === 409).length,
    19
  );

  const reel = await EvidenceReel.findById(reelId);

  assert.equal(reel.endorsements, 1);

  assert.equal(
    await AppealSignature.countDocuments({ reelId }),
    1
  );
});

test('rolls back when the reel does not exist', async () => {
  const missingId = new mongoose.Types.ObjectId();

  await assert.rejects(
    endorseReel({
      reelId: missingId,
      voterHash: 'a'.repeat(64),
    }),
    (error) => error.status === 404
  );

  assert.equal(
    await AppealSignature.countDocuments({
      reelId: missingId,
    }),
    0
  );
});

test('rejects missing voter session', async () => {
  const response = await request(app)
    .patch(`/api/v2/reels/${reelId}/endorse`)
    .set('Origin', origin)
    .send({});

  assert.equal(response.status, 401);
});

test('rejects client-provided voterHash', async () => {
  const cookie = await createVoter();

  const response = await request(app)
    .patch(`/api/v2/reels/${reelId}/endorse`)
    .set('Origin', origin)
    .set('Cookie', cookie)
    .send({
      voterHash: 'fake-identity',
    });

  assert.equal(response.status, 400);
});

test('persists the counter when evidence is fetched again', async () => {
  const cookie = await createVoter();

  await endorse(cookie);

  const response = await request(app)
    .get('/api/v2/reels');

  const reel = response.body.data.find(
    (item) => item._id === reelId
  );

  assert.equal(reel.endorsements, 1);
});

test('POST signatures returns HTTP 201', async () => {
  const cookie = await createVoter();
  const response = await endorse(cookie, 'post');

  assert.equal(response.status, 201);
  assert.equal(response.body.data.endorsements, 1);
});

test('rejects requests from untrusted origins', async () => {
  const cookie = await createVoter();

  const response = await request(app)
    .patch(`/api/v2/reels/${reelId}/endorse`)
    .set('Origin', 'https://untrusted.example')
    .set('Cookie', cookie)
    .send({});

  assert.equal(response.status, 403);
});

test('accepts same-origin proxied voter session without Origin header', async () => {
  const viaFetchSite = await request(app)
    .get('/api/v2/voter/session')
    .set('Sec-Fetch-Site', 'same-origin');

  assert.equal(viaFetchSite.status, 200);

  const viaReferer = await request(app)
    .get('/api/v2/voter/session')
    .set('Referer', `${origin}/reels`);

  assert.equal(viaReferer.status, 200);
});

test('rejects voter session from cross-site referer or missing headers', async () => {
  const crossSite = await request(app)
    .get('/api/v2/voter/session')
    .set('Referer', 'https://untrusted.example/page')
    .set('Sec-Fetch-Site', 'cross-site');

  assert.equal(crossSite.status, 403);

  const bare = await request(app).get('/api/v2/voter/session');

  assert.equal(bare.status, 403);
});
