import { z } from "zod";

import {
  dossierListSchema,
  dossierSchema,
  reelListSchema,
  petitionSchema,
  type CreateDossier,
} from "@s3t/shared";

import {
  authenticatedRequest,
  getCurrentFirebaseUser,
} from "../auth/auth.service";

const API_URL = import.meta.env.VITE_API_BASE_URL || "/api/v2";

async function civicRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  authenticated: boolean,
  init: RequestInit = {},
): Promise<T> {
  if (authenticated) {
    const user = getCurrentFirebaseUser();

    if (!user) {
      throw new Error("Authentication required");
    }

    return authenticatedRequest(user, path, schema, init);
  }

  const response = await fetch(`${API_URL}${path}`, init);

  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }

  return schema.parse(await response.json());
}

export function getReels(signal: AbortSignal) {
  return civicRequest(
    "/reels",
    reelListSchema,
    false,
    { signal },
  );
}

export function getDossiers(
  authenticated: boolean,
  signal: AbortSignal,
) {
  return civicRequest(
    "/dossiers",
    dossierListSchema,
    authenticated,
    { signal },
  );
}

export function getDossier(
  id: string,
  authenticated: boolean,
  signal: AbortSignal,
) {
  return civicRequest(
    `/dossiers/${encodeURIComponent(id)}`,
    dossierSchema,
    authenticated,
    { signal },
  );
}

export function submitDossier(data: CreateDossier, signal: AbortSignal) {
  return civicRequest(
    "/dossiers",
    dossierSchema,
    true,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal,
    },
  );
}

export function fetchPetition(
  authenticated: boolean,
  signal: AbortSignal,
) {
  return civicRequest(
    "/petition",
    petitionSchema,
    authenticated,
    { signal },
  );
}

export function submitPetition(signal: AbortSignal) {
  return civicRequest(
    "/petition/sign",
    petitionSchema,
    true,
    { method: "POST", signal },
  );
}
