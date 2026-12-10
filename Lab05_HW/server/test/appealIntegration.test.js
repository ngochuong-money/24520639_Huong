import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import EvidenceReel from '../models/EvidenceReel.js';
import AppealDraft from '../models/AppealDraft.js';
import Message from '../models/Message.js';
import { createAppealRouter } from '../routes/appealRoutes.js';
import { createVerifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
let replicaSet, reelId;
const authenticate = createVerifyFirebaseToken(async token => {
  if (!['one', 'two'].includes(token)) throw new Error('Invalid token');
  return { uid: token };
});
const app = express(); app.use(express.json());
app.use('/appeals', createAppealRouter(authenticate));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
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
  replicaSet = await MongoMemoryReplSet.create({
    binary,
    replSet: {
      count: 1,
      storageEngine: 'wiredTiger',
    },
  });

  await mongoose.connect(replicaSet.getUri());
  await Promise.all([AppealDraft.init(), EvidenceReel.init()]);
});
beforeEach(async () => {
  await Promise.all([AppealDraft.deleteMany({}), EvidenceReel.deleteMany({})]);
  const reel = await EvidenceReel.create({ evidenceKey: 'appeal-test', title: 'Simulated',
    playerTag: 'Himass', stage: 'Day 1', sourceUrl: 'https://example.com/', verificationStatus: 'simulated' });
  reelId = String(reel._id);
});
after(async () => { await mongoose.disconnect(); await replicaSet?.stop(); });
const text = 'Request an independent review of available evidence.';
function post(body, key = randomUUID(), token = 'one') {
  return request(app).post('/appeals/drafts').set('Authorization', `Bearer ${token}`).set('Idempotency-Key', key).send(body);
}
test('concurrent identical retries create exactly one private draft; conflicting content returns409', async () => {
  const key = randomUUID();
  const results = await Promise.all(Array.from({ length: 8 }, () => post({ reelId, verifiedData: text }, key)));
  assert.equal(results.filter(result => result.status === 201).length, 1);
  assert.equal(results.filter(result => result.status === 200).length, 7);
  assert.equal(new Set(results.map(result => result.body.data._id)).size, 1);
  assert.equal(await AppealDraft.countDocuments({}), 1);
  const stored = await AppealDraft.findOne({}).lean().exec();
  assert.equal(stored.authorId, 'one'); assert.equal(stored.verifiedData, text); assert.equal(stored.status, 'DRAFT');
  assert.equal((await post({ reelId, verifiedData: text + ' Changed.' }, key)).status, 409);
  assert.equal((await post({ reelId, verifiedData: text }, key, 'two')).status, 201);
  assert.equal(await AppealDraft.countDocuments({}), 2);
});
test('invalid authentication, forged consent/identity and missing evidence cause no inserts', async () => {
  assert.equal((await post({ reelId, verifiedData: text }, randomUUID(), 'invalid')).status, 401);
  for (const extra of [{ authorId: 'admin' }, { approved: true }, { skipConsent: true }, { status: 'PUBLISHED' }]) {
    assert.equal((await post({ reelId, verifiedData: text, ...extra })).status, 400);
  }
  assert.equal((await post({ reelId: new mongoose.Types.ObjectId().toString(), verifiedData: text })).status, 404);
  assert.equal(await AppealDraft.countDocuments({}), 0);
});
test('canonicalized text is stored exactly; no chat messages or endorsement mutations', async () => {
  const input = '  '+text+String.fromCodePoint(0,0x202e)+'  ';
  const result = await post({ reelId: reelId.toUpperCase(), verifiedData: input });
  assert.equal(result.status, 201);
  const stored = await AppealDraft.findById(result.body.data._id).lean().exec();
  assert.equal(stored.verifiedData, text); assert.equal(String(stored.reelId), reelId);
  assert.equal((await EvidenceReel.findById(reelId).lean().exec()).endorsements, 0);
  assert.equal(await Message.countDocuments({}), 0);
  assert.equal((await post({ reelId, verifiedData: 'short' })).status, 400);
  assert.equal((await post({ reelId, verifiedData: 'x'.repeat(2001) })).status, 400);
});
