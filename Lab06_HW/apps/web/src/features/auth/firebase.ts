import {
  getApp,
  getApps,
  initializeApp,
} from 'firebase/app';

import { connectAuthEmulator, getAuth } from 'firebase/auth';

import { z } from 'zod';

const firebaseConfigSchema = z.object({
  apiKey: z.string().min(1),

  authDomain: z.string().min(1),

  projectId: z.string().min(1),

  storageBucket: z.string().default(''),

  messagingSenderId: z.string().default(''),

  appId: z.string().min(1),
});

const config = firebaseConfigSchema.safeParse({
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY,

  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,

  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID,

  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,

  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,

  appId:
    import.meta.env.VITE_FIREBASE_APP_ID,
});

export const firebaseAuth = config.success
  ? getAuth(
      getApps().length
        ? getApp()
        : initializeApp(config.data),
    )
  : null;

const emulatorUrl = import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL;
if (firebaseAuth && emulatorUrl) {
  if (!import.meta.env.DEV || emulatorUrl !== 'http://127.0.0.1:9099') {
    throw new Error('Authentication emulator is restricted to local development tests');
  }
  if (!firebaseAuth.emulatorConfig) {
    connectAuthEmulator(firebaseAuth, emulatorUrl, { disableWarnings: true });
  }
}
