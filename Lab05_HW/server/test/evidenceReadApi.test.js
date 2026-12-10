import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import express from 'express';
import EvidenceReel from '../models/EvidenceReel.js';
import evidenceRoutes from '../routes/evidenceRoutes.js';

const id = '507f1f77bcf86cd799439011';
const record = { _id: id, playerTag: 'Himass', title: 'Reference', fps: null,
  verticalRecoilDeg: null, syncOffsetMs: null, verificationStatus: 'unverified',
  measurementMethod: 'Not measured', sourceUrl: 'https://example.com/source',
  createdAt: new Date(), banTimeline: [] };
const app = express();
app.use(express.json());
app.use('/reels', evidenceRoutes);
app.use((error, req, res, next) => { // same safe status as the application
  if (res.headersSent) return next(error);
  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
});
test('evidence reads validate identity, provenance, errors and share the actual three-route quota', async t => {
  let value = record;
  t.mock.method(EvidenceReel, 'findById', () => ({ lean: () => ({ exec: async () => {
    if (value instanceof Error) throw value;
    return value;
  } }) }));
  t.mock.method(EvidenceReel, 'find', () => ({ sort: () => ({ lean: () => ({ exec: async () => [record] }) }) }));
  let count = 0;
  async function get(path) { count++; return request(app).get(path); }
  const telemetry = await get(`/reels/${id}/telemetry`);
  assert.equal(telemetry.status, 200);
  assert.equal(telemetry.body.data.provenance.sourceUrl, record.sourceUrl);
  const timeline = await get(`/reels/${id}/ban-timeline`);
  assert.deepEqual(timeline.body.data, []);
  assert.equal(timeline.body.meta.evidenceTimestamp, null);
  assert.equal(timeline.body.meta.reelId, id);
  assert.equal((await get('/reels/invalid/telemetry')).status, 400);
  value = null;
  assert.equal((await get(`/reels/${id}/telemetry`)).status, 404);
  value = new Error('sensitive database details');
  const failure = await get(`/reels/${id}/ban-timeline`);
  assert.equal(failure.status, 500);
  assert.equal(JSON.stringify(failure.body).includes('sensitive'), false);
  value = record;
  const paths = ['/reels', `/reels/${id}/telemetry`, `/reels/${id}/ban-timeline`];
  while (count < 100) assert.equal((await get(paths[count % 3])).status, 200);
  const limited = await get('/reels');
  assert.equal(limited.status, 429);
  assert.equal(limited.body.error.code, 'RATE_LIMIT_EXCEEDED');
  assert.ok(limited.headers['retry-after']);
  assert.equal((await get(`/reels/${id}/TELEMETRY/`)).status, 429);
  assert.notEqual((await request(app).post(`/reels/${id}/signatures`).send({})).status, 429);
});
