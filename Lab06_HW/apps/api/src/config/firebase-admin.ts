import {
  cert,
  getApps,
  initializeApp,
} from 'firebase-admin/app';

import { getAuth } from 'firebase-admin/auth';

interface FirebaseAdminOptions {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

export function createFirebaseAdminAuth(
  options: FirebaseAdminOptions,
) {
  const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  if (emulator && (process.env.NODE_ENV !== 'test' || emulator !== '127.0.0.1:9099')) {
    throw new Error('Only the isolated local authentication emulator is allowed in tests');
  }
  const existing = getApps().find(
    (app) => app.name === 's3t-api',
  );

  const app = existing ?? initializeApp(
    {
      projectId: options.projectId,

      ...(emulator ? {} : { credential: cert({
        projectId: options.projectId,
        clientEmail: options.clientEmail,

        privateKey: options.privateKey.replace(
          /\\n/g,
          '\n',
        ),
      }) }),
    },
    's3t-api',
  );

  return getAuth(app);
}
