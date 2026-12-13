import { S3Client } from "@aws-sdk/client-s3";
import { z } from "zod";

const r2EnvSchema = z.object({
  R2_ACCOUNT_ID: z.string().regex(/^[a-f0-9]{32}$/i),

  R2_ACCESS_KEY_ID: z.string().min(1),

  R2_SECRET_ACCESS_KEY: z.string().min(1),

  R2_BUCKET_NAME: z.string().min(1),

  R2_PUBLIC_BASE_URL: z
    .url()
    .refine(
      (value) =>
        new URL(value).protocol === "https:" &&
        !new URL(value).username &&
        !new URL(value).password &&
        !new URL(value).search &&
        !new URL(value).hash,
      "R2 public URL must be an HTTPS base URL without credentials, query or fragment."
    ),
});

export function getR2Config() {
  return r2EnvSchema.parse(process.env);
}

let client: S3Client | undefined;

export function getR2Client(): S3Client {
  if (client) {
    return client;
  }

  const config = getR2Config();

  client = new S3Client({
    region: "auto",

    endpoint:
      `https://${config.R2_ACCOUNT_ID}` +
      ".r2.cloudflarestorage.com",

    credentials: {
      accessKeyId: config.R2_ACCESS_KEY_ID,

      secretAccessKey:
        config.R2_SECRET_ACCESS_KEY,
    },

    requestChecksumCalculation:
      "WHEN_REQUIRED",

    responseChecksumValidation:
      "WHEN_REQUIRED",
  });

  return client;
}
