import {
  initializeApp,
  getApp,
  getApps,
} from "firebase/app";

import { getAuth } from "firebase/auth";
import { z } from "zod";

const configSchema = z.object({
  apiKey: z.string().min(1),
  authDomain: z.string().min(1),
  projectId: z.string().min(1),
  storageBucket: z.string().optional(),
  messagingSenderId: z.string().optional(),
  appId: z.string().min(1),
});

const configResult = configSchema.safeParse({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,

  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,

  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID,

  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,

  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,

  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

export const firebaseConfigured = configResult.success;

export function getFirebaseAuth() {
  if (!configResult.success) {
    throw new Error("Firebase configuration is missing. Fill in client/.env and restart the dev server.");
  }

  const app = getApps().length === 0
    ? initializeApp(configResult.data)
    : getApp();

  return getAuth(app);
}
