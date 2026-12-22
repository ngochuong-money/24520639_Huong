import {
  createHmac,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';

import { z } from 'zod';

import {
  signMediaSchema,
  UPLOAD_TTL,
} from '@s3t/shared';

import type {
  ImageType,
  SignMediaInput,
} from '@s3t/shared';

export class MediaError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const ticketSchema = signMediaSchema.extend({
  id: z.uuid(),
  ownerId: z.uuid(),
  expiresAt: z.number().int(),
});

export type UploadTicket = z.infer<
  typeof ticketSchema
>;

function signature(
  value: string,
  secret: string,
): Buffer {
  return createHmac('sha256', Buffer.from(secret, 'hex'))
    .update(value)
    .digest();
}

export function issueTicket(
  ownerId: string,
  input: SignMediaInput,
  secret: string,
  now = Date.now(),
) {
  const payload: UploadTicket = {
    ...input,
    id: randomUUID(),
    ownerId,
    expiresAt: now + 900_000,
  };

  const encoded = Buffer
    .from(JSON.stringify(payload))
    .toString('base64url');

  return {
    payload,

    ticket: `${encoded}.${signature(
      encoded,
      secret,
    ).toString('base64url')}`,

    uploadExpiresAt: now + UPLOAD_TTL * 1000,
  };
}

export function verifyTicket(
  ticket: string,
  ownerId: string,
  secret: string,
  now = Date.now(),
): UploadTicket {
  const parts = ticket.split('.');

  const [data, mac] = parts;

  if (parts.length !== 2 || !data || !mac) {
    throw new MediaError(400, 'INVALID_TICKET', 'Invalid upload ticket');
  }

  const provided = Buffer.from(mac, 'base64url');
  const expected = signature(data, secret);

  if (
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    throw new MediaError(400, 'INVALID_TICKET', 'Invalid upload ticket');
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(
      Buffer.from(data, 'base64url').toString('utf8'),
    );
  } catch {
    throw new MediaError(400, 'INVALID_TICKET', 'Invalid upload ticket');
  }

  const result = ticketSchema.safeParse(parsed);

  if (!result.success) {
    throw new MediaError(400, 'INVALID_TICKET', 'Invalid upload ticket');
  }

  if (result.data.ownerId !== ownerId) {
    throw new MediaError(403, 'FORBIDDEN', 'Upload ownership mismatch');
  }

  if (result.data.expiresAt <= now) {
    throw new MediaError(410, 'TICKET_EXPIRED', 'Upload ticket expired');
  }

  return result.data;
}

export function detectImageType(
  bytes: Uint8Array,
): ImageType | null {
  const prefix = Buffer.from(bytes.subarray(0, 12));

  if (
    prefix.subarray(0, 3).equals(
      Buffer.from([0xff, 0xd8, 0xff]),
    )
  ) {
    return 'image/jpeg';
  }

  if (
    prefix.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    )
  ) {
    return 'image/png';
  }

  if (
    prefix.toString('ascii', 0, 4) === 'RIFF' &&
    prefix.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

export function validateImageSignature(bytes: Uint8Array, declaredType: ImageType) {
  const detected = detectImageType(bytes);
  if (!detected || detected !== declaredType) {
    throw new MediaError(415, 'INVALID_SIGNATURE', 'Image signature does not match MIME type');
  }
  return detected;
}

export function validateStorageMetadata(
  metadata: {
    ContentLength?: number | undefined;
    ContentType?: string | undefined;
    ETag?: string | undefined;
  },
  expected: SignMediaInput,
): string {
  if (
    metadata.ContentLength !== expected.size ||
    metadata.ContentType !== expected.contentType ||
    !metadata.ETag
  ) {
    throw new MediaError(
      422,
      'INVALID_MEDIA',
      'Stored file metadata does not match the upload contract',
    );
  }

  return metadata.ETag;
}
