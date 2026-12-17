import {
  sessionUserSchema,
} from '@s3t/shared';

import type { User } from 'firebase/auth';

import type { z } from 'zod';

import { firebaseAuth } from './firebase';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  '/api/v2';

export async function authenticatedRequest<T>(
  user: User,
  path: string,
  schema: z.ZodType<T>,
  init: RequestInit = {},
): Promise<T> {
  const token = await user.getIdToken();

  const headers = new Headers(init.headers);

  headers.set(
    'Authorization',
    `Bearer ${token}`,
  );

  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      ...init,
      headers,
    },
  );

  if (!response.ok) {
    throw new Error(
      `Request failed: ${response.status}`,
    );
  }

  const data: unknown = await response.json();

  return schema.parse(data);
}

export function getCurrentFirebaseUser(): User {
  const user = firebaseAuth?.currentUser;

  if (!user) {
    throw new Error(
      'Authentication is required',
    );
  }

  return user;
}

export function getSession(
  user: User,
  signal: AbortSignal,
) {
  return authenticatedRequest(
    user,
    '/auth/me',
    sessionUserSchema,
    { signal },
  );
}
