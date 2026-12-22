import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';

config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum([
    'development',
    'test',
    'production',
  ]).default('development'),

  PORT: z.coerce.number()
    .int()
    .min(1)
    .max(65535)
    .default(3000),

  CLIENT_ORIGIN: z.url()
    .default('http://127.0.0.1:5173'),

  CORS_ALLOWED_ORIGINS: z.string().default(""),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(3).default(0),
  HSTS_PRELOAD: z.enum(["true","false"]).default("false"),
  MONGODB_URI: z.string().default(''),

  DATABASE_URL: z.string().default(''),

  PUSHER_APP_ID: z.string().default(''),
  PUSHER_KEY: z.string().default(''),
  PUSHER_SECRET: z.string().default(''),
  PUSHER_CLUSTER: z.string().default(''),
  R2_ACCOUNT_ID: z.string().default(''),
  R2_ACCESS_KEY_ID: z.string().default(''),
  R2_SECRET_ACCESS_KEY: z.string().default(''),
  R2_BUCKET_NAME: z.string().default(''),
  MEDIA_TICKET_SECRET: z.string().default(''),

  FIREBASE_PROJECT_ID: z.string().default(''),

  FIREBASE_CLIENT_EMAIL: z.string().default(''),

  FIREBASE_PRIVATE_KEY: z.string().default(''),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  throw new Error(
    `Invalid environment configuration: ${
      result.error.issues
        .map((issue) => issue.path.join('.'))
        .join(', ')
    }`,
  );
}

export const env = result.data;

if (process.env.FIREBASE_AUTH_EMULATOR_HOST && env.NODE_ENV !== 'test') {
  throw new Error('Firebase Auth Emulator is restricted to test mode');
}
