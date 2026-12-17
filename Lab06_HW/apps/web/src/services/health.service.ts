import {
  healthResponseSchema,
} from '@s3t/shared';

import type {
  HealthResponse,
} from '@s3t/shared';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || '/api/v2';

export async function getHealth(
  signal: AbortSignal,
): Promise<HealthResponse> {
  const response = await fetch(
    `${API_BASE_URL}/health`,
    { signal },
  );

  if (!response.ok) {
    throw new Error(
      `Health request failed: ${response.status}`,
    );
  }

  const data: unknown = await response.json();

  return healthResponseSchema.parse(data);
}
