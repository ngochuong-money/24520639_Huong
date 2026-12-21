import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../../apps/api/src/app.js';
import { Appeal } from '../../apps/api/src/models/appeal.model.js';
import { IdempotencyRecord } from '../../apps/api/src/models/idempotency.model.js';
import { Dossier, Reel } from '../../apps/api/src/models/domain.models.js';
import type { AuthDependencies } from '../../apps/api/src/services/auth.types.js';

const dbName = 's3t_webmcp_test_' + randomUUID();
const ownerId = randomUUID();
const auth: AuthDependencies = {
  verifyToken: async token => token === 'valid-token' ? { firebaseUid: 'fixture', email: null } : null,
  resolveIdentity: async () => ({ id: ownerId, email: null, roles: ['USER'] }),
  getAuditLogs: async () => [],
  grantRole: async () => null,
};
const app = createApp({ clientOrigin: 'http://127.0.0.1:5173', auth });
beforeAll(async () => {
  const uri = process.env.TEST_MONGODB_URI;
  if (!uri) throw new Error('TEST_MONGODB_URI is required');
  await mongoose.connect(uri, { dbName });
  await Promise.all([Appeal.init(), IdempotencyRecord.init(), Dossier.init(), Reel.init()]);
});
afterAll(async () => {
  if (mongoose.connection.name === dbName) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

describe('WebMCP public resources and private draft API', () => {
  it('searches public reels literally and returns simulated telemetry', async () => {
    const reel = await Reel.create({ authorId: ownerId, title: 'Clip [fixture]', mediaKey: 'handcam-demo.mp4' });
    const response = await request(app).get('/api/v2/evidence/search').query({ query: '[fixture]', limit: 5 });
    expect(response.status).toBe(200);
    expect(response.body).toEqual([{ id: String(reel._id), title: reel.title, verificationStatus: 'UNVERIFIED' }]);
    const telemetry = await request(app).get('/api/v2/reels/' + reel._id + '/telemetry');
    expect(telemetry.status).toBe(200);
    expect(telemetry.body).toMatchObject({ reelId: String(reel._id), source: 'SIMULATED' });
    const dossier = await Dossier.create({ authorId: ownerId, title: 'Private fixture', summary: 'A private submission fixture for verification.' });
    expect((await request(app).get('/api/v2/dossiers/' + dossier._id)).status).toBe(404);
  });

  it('requires authentication and rejects injected fields without creating drafts', async () => {
    const body = { clientRequestId: randomUUID(), title: 'Test appeal', message: 'An isolated test appeal, never published.' };
    expect((await request(app).post('/api/v2/appeals/drafts').send(body)).status).toBe(401);
    expect((await request(app).post('/api/v2/appeals/drafts').set('Authorization','Bearer valid-token').send({ ...body, status: 'VERIFIED' })).status).toBe(400);
    expect(await Appeal.countDocuments()).toBe(0);
  });

  it('saves one private draft for repeated approved request IDs', async () => {
    const body = { clientRequestId: randomUUID(), title: 'Test appeal', message: 'An isolated test appeal, never published.' };
    const send = (data: typeof body) => request(app).post('/api/v2/appeals/drafts').set('Authorization','Bearer valid-token').send(data);
    const results = await Promise.all([send(body), send(body)]);
    expect(results.map(result => result.status)).toEqual([201, 201]);
    expect(results[0]?.body).toEqual(results[1]?.body);
    expect(await Appeal.countDocuments({ authorId: ownerId, status: 'DRAFT' })).toBe(1);
    expect((await send({ ...body, title: 'Different title' })).status).toBe(409);
  });
});
