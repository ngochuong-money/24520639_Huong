import { createHash, randomUUID } from 'node:crypto';

import { z } from 'zod';

import {
  signMediaSchema,
  mediaResultSchema,
  UPLOAD_TTL,
} from '@s3t/shared';

import type {
  ImageType,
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
  validateImageSignature,
} from './media-security.js';

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  ticketSecret: string;
  fetch?: typeof fetch;
  now?: () => number;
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

const API_ORIGIN = 'https://api.cloudinary.com';
const DELIVERY_TYPE = 'authenticated';
const ALLOWED_FORMATS = 'jpg,png,webp';
const VIEW_TTL = 300;

const FORMAT_BY_TYPE: Record<ImageType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// Only the upload response carries `etag`; the Admin resource lookup and
// rename responses do not, so fall back to the immutable asset_id + version.
const resourceSchema = z.object({
  public_id: z.string(),
  asset_id: z.string().min(1),
  version: z.number().int(),
  bytes: z.number().int(),
  format: z.string(),
  etag: z.string().min(1).optional(),
});

type CloudinaryResource = z.infer<typeof resourceSchema>;

/**
 * Cloudinary request signature: parameters sorted by key, joined as
 * key=value with "&", the API secret appended, then SHA-1 hex.
 * file, cloud_name, resource_type and api_key are never signed.
 */
export function cloudinarySignature(
  params: Record<string, string>,
  apiSecret: string,
): string {
  const payload = Object.keys(params)
    .filter((key) => params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return createHash('sha1')
    .update(payload + apiSecret)
    .digest('hex');
}

export function createMediaService(
  config: CloudinaryConfig,
): MediaService {
  if (!/^[a-f0-9]{64}$/i.test(config.ticketSecret)) {
    throw new Error('Invalid MEDIA_TICKET_SECRET');
  }

  if (!/^[a-z0-9_-]+$/i.test(config.cloudName)) {
    throw new Error('Invalid CLOUDINARY_CLOUD_NAME');
  }

  const http = config.fetch ?? fetch;
  const now = config.now ?? Date.now;
  const base = `${API_ORIGIN}/v1_1/${config.cloudName}`;
  const basicAuth = 'Basic ' + Buffer
    .from(`${config.apiKey}:${config.apiSecret}`)
    .toString('base64');

  function signed(params: Record<string, string>) {
    const withTime = {
      ...params,
      timestamp: String(Math.floor(now() / 1000)),
    };

    return {
      ...withTime,
      api_key: config.apiKey,
      signature: cloudinarySignature(withTime, config.apiSecret),
    };
  }

  async function parseResource(
    response: Response,
  ): Promise<CloudinaryResource> {
    if (!response.ok) {
      throw new MediaError(
        502,
        'STORAGE_ERROR',
        'Media storage request failed',
      );
    }

    const parsed = resourceSchema.safeParse(await response.json());

    if (!parsed.success) {
      throw new MediaError(
        502,
        'STORAGE_ERROR',
        'Unexpected media storage response',
      );
    }

    return parsed.data;
  }

  function validateResource(
    resource: CloudinaryResource,
    expected: SignMediaInput,
  ): string {
    if (
      resource.bytes !== expected.size ||
      resource.format !== FORMAT_BY_TYPE[expected.contentType]
    ) {
      throw new MediaError(
        422,
        'INVALID_MEDIA',
        'Stored file metadata does not match the upload contract',
      );
    }

    return resource.etag ?? `${resource.asset_id}:${resource.version}`;
  }

  function downloadUrl(
    publicId: string,
    contentType: ImageType,
  ): string {
    const params = signed({
      public_id: publicId,
      format: FORMAT_BY_TYPE[contentType],
      type: DELIVERY_TYPE,
      expires_at: String(Math.floor(now() / 1000) + VIEW_TTL),
    });

    return `${base}/image/download?${new URLSearchParams(params).toString()}`;
  }

  async function lookup(publicId: string) {
    const response = await http(
      `${base}/resources/image/${DELIVERY_TYPE}/${publicId
        .split('/')
        .map(encodeURIComponent)
        .join('/')}`,
      { headers: { Authorization: basicAuth } },
    );

    if (response.status === 404) {
      throw new MediaError(
        409,
        'UPLOAD_NOT_FOUND',
        'Uploaded object was not found',
      );
    }

    return parseResource(response);
  }

  function result(asset: StoredMedia): MediaResult {
    return mediaResultSchema.parse({
      asset: {
        id: asset._id,
        contentType: asset.contentType,
        size: asset.size,
        kind: asset.kind,
        createdAt: asset.createdAt.toISOString(),
      },

      viewUrl: downloadUrl(asset.objectKey, asset.contentType),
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
        now(),
      );

      const uploadFields = signed({
        public_id: `staging/${ownerId}/${issued.payload.id}`,
        type: DELIVERY_TYPE,
        overwrite: 'false',
        allowed_formats: ALLOWED_FORMATS,
      });

      return {
        uploadUrl: `${base}/image/upload`,
        uploadFields,
        ticket: issued.ticket,
        expiresAt: Math.min(
          issued.uploadExpiresAt,
          now() + UPLOAD_TTL * 1000,
        ),
        finalizeExpiresAt: issued.payload.expiresAt,
      };
    },

    async complete(ownerId, ticket) {
      const payload = verifyTicket(
        ticket,
        ownerId,
        config.ticketSecret,
        now(),
      );

      const existing = await MediaAsset.findOne({
        _id: payload.id,
        ownerId,
      });

      if (existing) {
        return result(existing);
      }

      const stagingId = `staging/${ownerId}/${payload.id}`;
      const finalId = `media/${ownerId}/${payload.id}`;

      validateResource(await lookup(stagingId), payload);

      const original = await http(
        downloadUrl(stagingId, payload.contentType),
      );

      if (!original.ok) {
        throw new MediaError(
          415, 'INVALID_MEDIA', 'Unable to validate image signature',
        );
      }

      const bytes = new Uint8Array(await original.arrayBuffer());

      if (bytes.length !== payload.size) {
        throw new MediaError(
          422,
          'INVALID_MEDIA',
          'Stored file metadata does not match the upload contract',
        );
      }

      validateImageSignature(bytes.subarray(0, 12), payload.contentType);

      const renamed = await parseResource(
        await http(`${base}/image/rename`, {
          method: 'POST',
          body: new URLSearchParams(signed({
            from_public_id: stagingId,
            to_public_id: finalId,
            type: DELIVERY_TYPE,
            overwrite: 'false',
          })),
        }),
      );

      const finalETag = validateResource(renamed, payload);

      return persist(
        payload.id,
        ownerId,
        finalId,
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

      validateImageSignature(buffer, parsed.data.contentType);

      const id = randomUUID();
      const publicId = `media/${ownerId}/${id}`;

      const form = new FormData();

      for (const [key, value] of Object.entries(signed({
        public_id: publicId,
        type: DELIVERY_TYPE,
        overwrite: 'false',
        allowed_formats: ALLOWED_FORMATS,
      }))) {
        form.append(key, value);
      }

      form.append(
        'file',
        new Blob([new Uint8Array(buffer)], {
          type: parsed.data.contentType,
        }),
      );

      const uploaded = await parseResource(
        await http(`${base}/image/upload`, {
          method: 'POST',
          body: form,
        }),
      );

      const etag = validateResource(uploaded, parsed.data);

      return persist(
        id,
        ownerId,
        publicId,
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
