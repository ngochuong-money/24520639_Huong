import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';

import { z } from 'zod';

config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  PORT: z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .default(3000),

  CLIENT_ORIGIN: z
    .url()
    .default('http://127.0.0.1:5173'),

  MONGODB_URI: z.string().default(''),

  DATABASE_URL: z.string().default(''),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const fields = result.error.issues.map(
    (issue) => issue.path.join('.'),
  );

  throw new Error(
    `Invalid environment configuration: ${fields.join(', ')}`,
  );
}

export const env = result.data;
