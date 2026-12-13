import {
  cert,
  getApps,
  initializeApp,
} from "firebase-admin/app";

import { getAuth } from "firebase-admin/auth";
import { z } from "zod";

const firebaseEnvSchema = z.object({
  FIREBASE_PROJECT_ID: z.string().min(1),
  FIREBASE_CLIENT_EMAIL: z.email(),
  FIREBASE_PRIVATE_KEY: z.string().min(1),
});

export function getFirebaseAuth() {
  const existingApp = getApps()[0];

  if (existingApp) {
    return getAuth(existingApp);
  }

  const config = firebaseEnvSchema.parse(
    process.env
  );

  const app = initializeApp({
    credential: cert({
      projectId: config.FIREBASE_PROJECT_ID,

      clientEmail: config.FIREBASE_CLIENT_EMAIL,

      privateKey:
        config.FIREBASE_PRIVATE_KEY.replace(
          /\\n/g,
          "\n"
        ),
    }),
  });

  return getAuth(app);
}
