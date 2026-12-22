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
  validateImageSignature,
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

describe("Actual media signatures", () => {
  const jpeg = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0,
  ]);

  const png = Buffer.from([
    0x89, 0x50, 0x4e, 0x47,
    0x0d, 0x0a, 0x1a, 0x0a,
  ]);

  const webp = Buffer.from([
    0x52, 0x49, 0x46, 0x46,
    0x10, 0x00, 0x00, 0x00,
    0x57, 0x45, 0x42, 0x50,
  ]);

  it("detects JPEG signature", () => {
    expect(
      detectImageType(jpeg),
    ).toBe("image/jpeg");
  });

  it("detects PNG signature", () => {
    expect(
      detectImageType(png),
    ).toBe("image/png");
  });

  it("detects WebP signature", () => {
    expect(
      detectImageType(webp),
    ).toBe("image/webp");
  });

  it("rejects spoofed MIME type", () => {
    expect(() =>
      validateImageSignature(
        jpeg,
        "image/png",
      ),
    ).toThrow();
  });

  it("rejects arbitrary text files", () => {
    expect(
      detectImageType(
        Buffer.from("synthetic text fixture"),
      ),
    ).toBeNull();
  });

  it("rejects incomplete signatures", () => {
    expect(
      detectImageType(
        Buffer.from([0x89, 0x50]),
      ),
    ).toBeNull();
  });

  it("rejects RIFF without WEBP identifier", () => {
    expect(
      detectImageType(
        Buffer.from("RIFF0000WAVE"),
      ),
    ).toBeNull();
  });

  it("rejects empty files", () => {
    expect(
      detectImageType(Buffer.alloc(0)),
    ).toBeNull();
  });
});
