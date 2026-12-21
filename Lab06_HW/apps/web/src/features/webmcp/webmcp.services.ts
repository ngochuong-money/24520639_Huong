import { z } from "zod";

import {
  evidenceResultSchema,
  telemetryResultSchema,
} from "./webmcp.schemas";

const BASE =
  import.meta.env.VITE_API_BASE_URL ||
  "/api/v2";

async function readPublic<T>(
  path: string,
  schema: z.ZodType<T>,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(
    `${BASE}${path}`,
    {
      method: "GET",
      ...(signal ? { signal } : {}),
      credentials: "omit",
    },
  );

  if (!response.ok) {
    throw new Error("Resource unavailable");
  }

  return schema.parse(
    await response.json(),
  );
}

export function searchPublicEvidence(
  query: string,
  limit: number,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    query,
    limit: String(limit),
  });

  return readPublic(
    `/evidence/search?${params}`,

    z.array(evidenceResultSchema).max(20),

    signal,
  );
}

export function getPublicTelemetry(
  reelId: string,
  signal?: AbortSignal,
) {
  return readPublic(
    `/reels/${encodeURIComponent(reelId)}/telemetry`,

    telemetryResultSchema,

    signal,
  );
}

export function getPublicDossier(
  dossierId: string,
  signal?: AbortSignal,
) {
  return readPublic(
    `/dossiers/${encodeURIComponent(dossierId)}`,

    z.object({
      id: z.string(),
      title: z.string(),
      createdAt: z.iso.datetime(),
      verificationStatus: z.string(),
    }),

    signal,
  );
}
