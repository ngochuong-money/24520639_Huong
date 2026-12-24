import {
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import request from 'supertest';
import { randomUUID } from 'node:crypto';

import { createApp } from '../../apps/api/src/app.js';

import type {
  AuthDependencies,
} from '../../apps/api/src/services/auth.types.js';

import type {
  MediaService,
} from '../../apps/api/src/services/media.service.js';

import {
  MAX_IMAGE_BYTES,
} from '../../packages/shared/src/index.js';

const owner =
  'a1ddca54-1ce0-48dd-a49e-ec1db0ab6692';

const auth: AuthDependencies = {
  verifyToken: vi.fn(async (token) =>
    token === 'valid-token'
      ? {
          firebaseUid: 'test-uid',
          email: null,
        }
      : null,
  ),

  resolveIdentity: vi.fn(async () => ({
    id: owner,
    email: null,
    roles: ['USER' as const],
  })),

  getAuditLogs: vi.fn(async () => []),

  grantRole: vi.fn(async () => null),
};

function setup(testOwner = owner) {
  const media: MediaService = {
    sign: vi.fn(async () => ({
      uploadUrl: 'https://example.test/upload',
      uploadFields: {},
      ticket: 'test-ticket',
      expiresAt: Date.now() + 300_000,
      finalizeExpiresAt: Date.now() + 900_000,
    })),

    complete: vi.fn(async () => {
      throw new Error('Unexpected completion');
    }),

    avatar: vi.fn(async () => {
      throw new Error('Unexpected avatar upload');
    }),

    view: vi.fn(async () => {
      throw new Error('Unexpected media lookup');
    }),
  };

  const app = createApp({
    clientOrigin: 'http://127.0.0.1:5173',
    auth: testOwner === owner ? auth : { ...auth, resolveIdentity: async () => ({id:testOwner,email:null,roles:["USER"]}) },
    media,
  });

  return { app, media };
}

describe('Media API', () => {
  it('rejects unauthenticated signing', async () => {
    const { app, media } = setup();

    const response = await request(app)
      .post('/api/v2/media/sign')
      .send({
        contentType: 'image/png',
        size: 1024,
      });

    expect(response.status).toBe(401);
    expect(media.sign).not.toHaveBeenCalled();
  });

  it('uses the verified PostgreSQL owner ID', async () => {
    const { app, media } = setup();

    const payload = {
      contentType: 'image/png',
      size: 1024,
    };

    const response = await request(app)
      .post('/api/v2/media/sign')
      .set('Authorization', 'Bearer valid-token')
      .send(payload);

    expect(response.status).toBe(200);

    expect(media.sign).toHaveBeenCalledWith(
      owner,
      payload,
    );
  });

  it.each([
    {
      contentType: 'image/svg+xml',
      size: 1024,
    },
    {
      contentType: 'image/png',
      size: MAX_IMAGE_BYTES + 1,
    },
    {
      contentType: 'image/png',
      size: 1024,
      ownerId: 'forged-owner',
    },
  ])('rejects invalid signing payloads', async (payload) => {
    const { app, media } = setup();

    const response = await request(app)
      .post('/api/v2/media/sign')
      .set('Authorization', 'Bearer valid-token')
      .send(payload);

    expect(response.status).toBe(400);
    expect(media.sign).not.toHaveBeenCalled();
  });

  it('rejects unauthorized avatar upload', async () => {
    const { app, media } = setup();

    const response = await request(app)
      .post('/api/v2/media/avatar');

    expect(response.status).toBe(401);
    expect(media.avatar).not.toHaveBeenCalled();
  });
});


it("rejects spoofed avatar MIME before calling media storage", async () => {
  const {app,media}=setup(randomUUID());
  const response=await request(app).post("/api/v2/media/avatar").set("Authorization","Bearer valid-token").attach("avatar",Buffer.from("not an image"),{filename:"fake.png",contentType:"image/png"});
  expect(response.status).toBe(415);
  expect(media.avatar).not.toHaveBeenCalled();
});

it("accepts a real PNG avatar and limits signing per verified user", async () => {
  const {app,media}=setup(randomUUID());
  const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/jWQAAAAASUVORK5CYII=","base64");
  vi.mocked(media.avatar).mockResolvedValueOnce({asset:{id:randomUUID(),contentType:"image/png",size:png.length,kind:"avatar",createdAt:new Date().toISOString()},viewUrl:"https://example.test/avatar.png"});
  const avatar=await request(app).post("/api/v2/media/avatar").set("Authorization","Bearer valid-token").attach("avatar",png,{filename:"avatar.png",contentType:"image/png"});
  expect(avatar.status).toBe(201);
  for(let index=0;index<20;index++){
    const signed=await request(app).post("/api/v2/media/sign").set("Authorization","Bearer valid-token").send({contentType:"image/png",size:png.length});
    expect(signed.status).toBe(200);
  }
  const blocked=await request(app).post("/api/v2/media/sign").set("Authorization","Bearer valid-token").send({contentType:"image/png",size:png.length});
  expect(blocked.status).toBe(429);
  expect(blocked.body.error.code).toBe("RATE_LIMIT_EXCEEDED");
  expect(media.sign).toHaveBeenCalledTimes(20);
});
