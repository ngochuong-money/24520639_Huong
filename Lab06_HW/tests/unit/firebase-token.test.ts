import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Auth } from 'firebase-admin/auth';
import { createFirebaseAdminAuth } from '../../apps/api/src/config/firebase-admin.js';
import { createTokenVerifier } from '../../apps/api/src/services/firebase-auth.service.js';

afterEach(() => vi.unstubAllEnvs());

describe('Firebase ID token verification', () => {
  it('checks revocation and extracts only verified identity', async () => {
    const verifyIdToken = vi.fn<Auth['verifyIdToken']>().mockResolvedValue({
      uid: 'verified-uid', sub: 'verified-uid', email: 'member@example.test',
      aud: 'project', auth_time: 1, exp: 3, iat: 2, iss: 'issuer',
      firebase: { identities: {}, sign_in_provider: 'password' }, role: 'ADMIN',
    });
    const verify = createTokenVerifier({ verifyIdToken });
    await expect(verify('id-token')).resolves.toEqual({ firebaseUid: 'verified-uid', email: 'member@example.test' });
    expect(verifyIdToken).toHaveBeenCalledWith('id-token', true);
  });

  it.each(['auth/argument-error', 'auth/invalid-id-token', 'auth/id-token-expired',
    'auth/id-token-revoked', 'auth/user-disabled', 'auth/user-not-found'])('rejects %s', async (code) => {
    const verifyIdToken = vi.fn<Auth['verifyIdToken']>().mockRejectedValue({ code });
    await expect(createTokenVerifier({ verifyIdToken })('invalid')).resolves.toBeNull();
  });

  it('propagates infrastructure failures rather than treating them as credentials', async () => {
    const error = new Error('provider unavailable');
    const verifyIdToken = vi.fn<Auth['verifyIdToken']>().mockRejectedValue(error);
    await expect(createTokenVerifier({ verifyIdToken })('token')).rejects.toBe(error);
  });
  it('rejects emulator configuration outside test mode', () => {
    vi.stubEnv('FIREBASE_AUTH_EMULATOR_HOST', '127.0.0.1:9099');
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => createFirebaseAdminAuth({ projectId: 'demo-s3t-pulse', clientEmail: '', privateKey: '' })).toThrow('isolated local');
  });

});
