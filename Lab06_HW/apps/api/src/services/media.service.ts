import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';

import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  CopyObjectCommand,
  S3ServiceException,
} from '@aws-sdk/client-s3';

import {
  getSignedUrl,
} from '@aws-sdk/s3-request-presigner';

import {
  signMediaSchema,
  mediaResultSchema,
  UPLOAD_TTL,
} from '@s3t/shared';

import type {
  SignMediaInput,
  SignedUpload,
  MediaResult,
} from '@s3t/shared';

import { MediaAsset } from '../models/media.model.js';

import type {
  StoredMedia,
} from '../models/media.model.js';

import {
  MediaError,
  issueTicket,
  verifyTicket,
  detectImageType,
  validateStorageMetadata,
} from './media-security.js';

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  ticketSecret: string;
}

export interface MediaService {
  sign(
    ownerId: string,
    input: SignMediaInput,
  ): Promise<SignedUpload>;

  complete(
    ownerId: string,
    ticket: string,
  ): Promise<MediaResult>;

  avatar(
    ownerId: string,
    contentType: string,
    buffer: Buffer,
  ): Promise<MediaResult>;

  view(
    ownerId: string,
    id: string,
  ): Promise<MediaResult>;
}

export function createMediaService(
  config: R2Config,
): MediaService {
  if (!/^[a-f0-9]{64}$/i.test(config.ticketSecret)) {
    throw new Error('Invalid MEDIA_TICKET_SECRET');
  }

  const client = new S3Client({
    region: 'auto',

    endpoint:
      `https://${config.accountId}.r2.cloudflarestorage.com`,

    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },

    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });

  const Bucket = config.bucket;

  async function head(Key: string) {
    try {
      return await client.send(
        new HeadObjectCommand({ Bucket, Key }),
      );
    } catch (error: unknown) {
      if (
        error instanceof S3ServiceException &&
        error.$metadata.httpStatusCode === 404
      ) {
        throw new MediaError(
          409,
          'UPLOAD_NOT_FOUND',
          'Uploaded object was not found',
        );
      }

      throw error;
    }
  }

  async function result(
    asset: StoredMedia,
  ): Promise<MediaResult> {
    const viewUrl = await getSignedUrl(
      client,

      new GetObjectCommand({
        Bucket,
        Key: asset.objectKey,
      }),

      { expiresIn: 300 },
    );

    return mediaResultSchema.parse({
      asset: {
        id: asset._id,
        contentType: asset.contentType,
        size: asset.size,
        kind: asset.kind,
        createdAt: asset.createdAt.toISOString(),
      },

      viewUrl,
    });
  }

  async function persist(
    id: string,
    ownerId: string,
    objectKey: string,
    input: SignMediaInput,
    etag: string,
    kind: 'image' | 'avatar',
  ): Promise<MediaResult> {
    const asset = await MediaAsset.findOneAndUpdate(
      { _id: id },

      {
        $setOnInsert: {
          ownerId,
          objectKey,
          contentType: input.contentType,
          size: input.size,
          etag,
          kind,
          createdAt: new Date(),
        },
      },

      {
        upsert: true,
        new: true,
        runValidators: true,
      },
    );

    if (!asset || asset.ownerId !== ownerId) {
      throw new MediaError(
        403,
        'FORBIDDEN',
        'Invalid media ownership',
      );
    }

    return result(asset);
  }

  return {
    async sign(ownerId, input) {
      const issued = issueTicket(
        ownerId,
        input,
        config.ticketSecret,
      );

      const Key =
        `staging/${ownerId}/${issued.payload.id}`;

      const uploadUrl = await getSignedUrl(
        client,

        new PutObjectCommand({
          Bucket,
          Key,
          ContentType: input.contentType,
          ContentLength: input.size,
          IfNoneMatch: '*',
        }),

        {
          expiresIn: UPLOAD_TTL,

          signableHeaders: new Set([
            'content-type',
            'content-length',
            'if-none-match',
          ]),
        },
      );

      const signedHeaders = new URL(uploadUrl)
        .searchParams
        .get('X-Amz-SignedHeaders')
        ?.split(';') ?? [];

      for (const header of [
        'content-type',
        'content-length',
        'if-none-match',
      ]) {
        if (!signedHeaders.includes(header)) {
          throw new Error(
            `Required signed header is missing: ${header}`,
          );
        }
      }

      return {
        uploadUrl,
        ticket: issued.ticket,
        expiresAt: issued.uploadExpiresAt,
        finalizeExpiresAt: issued.payload.expiresAt,
      };
    },

    async complete(ownerId, ticket) {
      const payload = verifyTicket(
        ticket,
        ownerId,
        config.ticketSecret,
      );

      const existing = await MediaAsset.findOne({
        _id: payload.id,
        ownerId,
      });

      if (existing) {
        return result(existing);
      }

      const stagingKey =
        `staging/${ownerId}/${payload.id}`;

      const finalKey =
        `media/${ownerId}/${payload.id}`;

      const metadata = await head(stagingKey);

      const etag = validateStorageMetadata(
        metadata,
        payload,
      );

      const prefix = await client.send(
        new GetObjectCommand({
          Bucket,
          Key: stagingKey,
          Range: 'bytes=0-11',
          IfMatch: etag,
        }),
      );

      if (!prefix.Body || prefix.ContentLength !== 12) {
        if (prefix.Body instanceof Readable) {
          prefix.Body.destroy();
        }

        throw new MediaError(
          422,
          'INVALID_MEDIA',
          'Unable to validate image signature',
        );
      }

      const bytes =
        await prefix.Body.transformToByteArray();

      if (detectImageType(bytes) !== payload.contentType) {
        throw new MediaError(
          415,
          'INVALID_SIGNATURE',
          'Image signature does not match MIME type',
        );
      }

      await client.send(
        new CopyObjectCommand({
          Bucket,
          Key: finalKey,

          CopySource: `${Bucket}/${stagingKey}`,
          CopySourceIfMatch: etag,

          MetadataDirective: 'REPLACE',
          ContentType: payload.contentType,
          CacheControl: 'private, no-store',
        }),
      );

      const finalETag = validateStorageMetadata(
        await head(finalKey),
        payload,
      );

      return persist(
        payload.id,
        ownerId,
        finalKey,
        payload,
        finalETag,
        'image',
      );
    },

    async avatar(ownerId, contentType, buffer) {
      const parsed = signMediaSchema.safeParse({
        contentType,
        size: buffer.length,
      });

      if (!parsed.success) {
        throw new MediaError(
          400,
          'INVALID_AVATAR',
          'Invalid avatar size or MIME type',
        );
      }

      if (detectImageType(buffer) !== contentType) {
        throw new MediaError(
          415,
          'INVALID_SIGNATURE',
          'Invalid avatar file signature',
        );
      }

      const id = randomUUID();

      const Key = `media/${ownerId}/${id}`;

      await client.send(
        new PutObjectCommand({
          Bucket,
          Key,
          Body: buffer,
          ContentType: parsed.data.contentType,
          ContentLength: buffer.length,
          IfNoneMatch: '*',
          CacheControl: 'private, no-store',
        }),
      );

      const etag = validateStorageMetadata(
        await head(Key),
        parsed.data,
      );

      return persist(
        id,
        ownerId,
        Key,
        parsed.data,
        etag,
        'avatar',
      );
    },

    async view(ownerId, id) {
      const asset = await MediaAsset.findOne({
        _id: id,
        ownerId,
      });

      if (!asset) {
        throw new MediaError(
          404,
          'MEDIA_NOT_FOUND',
          'Media not found',
        );
      }

      return result(asset);
    },
  };
}
