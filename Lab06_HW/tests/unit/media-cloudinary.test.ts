import { createHash } from 'node:crypto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = vi.hoisted(() => ({
  findOne: vi.fn(),
  findOneAndUpdate: vi.fn(),
}));

vi.mock('../../apps/api/src/models/media.model.js', () => ({
  MediaAsset: store,
}));

import {
  cloudinarySignature,
  createMediaService,
} from '../../apps/api/src/services/media.service.js';

const owner = 'a1ddca54-1ce0-48dd-a49e-ec1db0ab6692';
const secret = 'a'.repeat(64);
const now = 1_800_000_000_000;
const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 1, 2, 3, 4]);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

function setup(fetchImpl: typeof fetch) {
  return createMediaService({
    cloudName: 'demo-cloud',
    apiKey: 'key123',
    apiSecret: 'shh',
    ticketSecret: secret,
    fetch: fetchImpl,
    now: () => now,
  });
}

beforeEach(() => {
  store.findOne.mockReset().mockResolvedValue(null);
  store.findOneAndUpdate.mockReset().mockImplementation(
    async (_filter: unknown, update: { $setOnInsert: Record<string, unknown> }) => ({
      _id: (_filter as { _id: string })._id,
      ...update.$setOnInsert,
    }),
  );
});

describe('Cloudinary media service', () => {
  it('signs sorted parameters with SHA-1 and the API secret', () => {
    const expected = createHash('sha1')
      .update('public_id=a/b&timestamp=10shh')
      .digest('hex');

    expect(cloudinarySignature({ timestamp: '10', public_id: 'a/b' }, 'shh')).toBe(expected);
  });

  it('returns signed private upload fields scoped to the owner staging path', async () => {
    const service = setup(vi.fn());
    const signed = await service.sign(owner, { contentType: 'image/png', size: 16 });

    expect(signed.uploadUrl).toBe('https://api.cloudinary.com/v1_1/demo-cloud/image/upload');
    expect(signed.uploadFields.public_id).toMatch(new RegExp(`^staging/${owner}/`));
    expect(signed.uploadFields.type).toBe('authenticated');
    expect(signed.uploadFields.overwrite).toBe('false');
    expect(signed.uploadFields.api_key).toBe('key123');

    const { api_key: _key, signature, ...rest } = signed.uploadFields;
    expect(signature).toBe(cloudinarySignature(rest, 'shh'));
  });

  it('verifies size, format and magic bytes before promoting the upload', async () => {
    const calls: string[] = [];
    const fetchImpl = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      calls.push(url);
      if (url.includes('/resources/image/authenticated/')) {
        return json({ public_id: 'x', asset_id: 'a1', version: 1, bytes: 16, format: 'png' });
      }
      if (url.includes('/image/download')) return new Response(png);
      if (url.endsWith('/image/rename')) {
        return json({ public_id: 'y', asset_id: 'a1', version: 1, bytes: 16, format: 'png' });
      }
      return new Response(null, { status: 500 });
    }) as unknown as typeof fetch;

    const service = setup(fetchImpl);
    const signed = await service.sign(owner, { contentType: 'image/png', size: 16 });
    const result = await service.complete(owner, signed.ticket);

    expect(result.asset.kind).toBe('image');
    expect(result.viewUrl).toContain('https://api.cloudinary.com/v1_1/demo-cloud/image/download?');
    expect(calls.at(-2)).toContain('/image/download');
    expect(calls.at(-1)).toMatch(/\/image\/rename$/);
    expect(store.findOneAndUpdate).toHaveBeenCalledOnce();
    expect(store.findOneAndUpdate.mock.calls[0]?.[1]).toMatchObject({
      $setOnInsert: { etag: 'a1:1', objectKey: expect.stringMatching(/^media\//) },
    });
  });

  it('rejects a stored file whose bytes are not the declared image type', async () => {
    const fetchImpl = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes('/resources/')) {
        return json({ public_id: 'x', asset_id: 'a1', version: 1, bytes: 16, format: 'png' });
      }
      return new Response(new Uint8Array(16));
    }) as unknown as typeof fetch;

    const service = setup(fetchImpl);
    const signed = await service.sign(owner, { contentType: 'image/png', size: 16 });

    await expect(service.complete(owner, signed.ticket)).rejects.toMatchObject({ status: 415 });
    expect(store.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('reports a missing staging upload as a conflict', async () => {
    const service = setup(vi.fn(async () => new Response(null, { status: 404 })) as unknown as typeof fetch);
    const signed = await service.sign(owner, { contentType: 'image/png', size: 16 });

    await expect(service.complete(owner, signed.ticket)).rejects.toMatchObject({ status: 409 });
  });
});
