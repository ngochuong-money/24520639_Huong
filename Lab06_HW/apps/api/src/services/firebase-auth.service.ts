import type { Auth } from 'firebase-admin/auth';

import type {
  VerifiedIdentity,
} from './auth.types.js';

import { z } from 'zod';

const errorCodeSchema = z.object({
  code: z.string(),
});

const invalidTokenCodes = new Set([
  'auth/argument-error',
  'auth/invalid-argument',
  'auth/invalid-id-token',
  'auth/id-token-expired',
  'auth/id-token-revoked',
  'auth/user-disabled',
  'auth/user-not-found',
]);

export function createTokenVerifier(
  auth: Pick<Auth, 'verifyIdToken'>,
) {
  return async (
    token: string,
  ): Promise<VerifiedIdentity | null> => {
    try {
      const decoded = await auth.verifyIdToken(
        token,
        true,
      );

      return {
        firebaseUid: decoded.uid,

        email: decoded.email ?? null,
      };
    } catch (error: unknown) {
      const result =
        errorCodeSchema.safeParse(error);

      if (
        result.success &&
        invalidTokenCodes.has(result.data.code)
      ) {
        return null;
      }

      throw error;
    }
  };
}
