import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../app.js';

test('Rejects unsupported player filters', async () => {
  const response = await request(app)
    .get('/api/v2/reels?player=invalid');

  assert.equal(response.status, 400);
});

test('Rejects unsupported stage filters', async () => {
  const response = await request(app)
    .get('/api/v2/reels?stage=invalid');

  assert.equal(response.status, 400);
});

test('Rejects malformed telemetry ObjectId', async () => {
  const response = await request(app)
    .get('/api/v2/reels/invalid/telemetry');

  assert.equal(response.status, 400);
});

test('Rejects malformed timeline ObjectId', async () => {
  const response = await request(app)
    .get('/api/v2/reels/invalid/ban-timeline');

  assert.equal(response.status, 400);
});

test('Rejects repeated player parameters', async () => {
  const response = await request(app)
    .get('/api/v2/reels?player=Himass&player=TanVuu');

  assert.equal(response.status, 400);
});
