import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  randomBytes,
  randomUUID,
} from 'node:crypto';

import {
  issueTicket,
  verifyTicket,
  detectImageType,
  validateStorageMetadata,
} from '../../apps/api/src/services/media-security.js';

import {
  MAX_IMAGE_BYTES,
  signMediaSchema,
} from '../../packages/shared/src/index.js';

const secret = randomBytes(32).toString('hex');
const owner = randomUUID();

const input = {
  contentType: 'image/png',
  size: 1024,
} as const;

describe('Media security', () => {
  it('accepts the allowed image types', () => {
    for (const contentType of [
      'image/jpeg',
      'image/png',
      'image/webp',
    ]) {
      expect(
        signMediaSchema.safeParse({
          contentType,
          size: 1024,
        }).success,
      ).toBe(true);
    }
  });

  it('rejects unsupported MIME types', () => {
    expect(
      signMediaSchema.safeParse({
        contentType: 'image/svg+xml',
        size: 1024,
      }).success,
    ).toBe(false);
  });

  it('rejects oversized files', () => {
    expect(
      signMediaSchema.safeParse({
        ...input,
        size: MAX_IMAGE_BYTES + 1,
      }).success,
    ).toBe(false);
  });

  it('rejects client-controlled keys', () => {
    expect(
      signMediaSchema.safeParse({
        ...input,
        objectKey: 'another-user/image.png',
      }).success,
    ).toBe(false);
  });

  it('rejects forged and transferred tickets', () => {
    const { ticket } = issueTicket(owner, input, secret);

    expect(
      verifyTicket(ticket, owner, secret).ownerId,
    ).toBe(owner);

    expect(() =>
      verifyTicket(ticket, randomUUID(), secret),
    ).toThrow('Upload ownership mismatch');

    expect(() =>
      verifyTicket(`x${ticket}`, owner, secret),
    ).toThrow('Invalid upload ticket');
  });

  it('rejects expired tickets', () => {
    const { ticket } = issueTicket(
      owner,
      input,
      secret,
      1000,
    );

    expect(() =>
      verifyTicket(ticket, owner, secret, 901_001),
    ).toThrow('Upload ticket expired');
  });

  it('rejects fake image signatures', () => {
    expect(
      detectImageType(Buffer.from('not an image')),
    ).toBeNull();

    expect(
      detectImageType(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      ),
    ).toBe('image/png');
  });

  it('rejects mismatched storage metadata', () => {
    expect(() =>
      validateStorageMetadata(
        {
          ContentLength: 999,
          ContentType: 'image/png',
          ETag: '"test"',
        },
        input,
      ),
    ).toThrow();
  });
});
