import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'

export function getAdminAuth() {
  if (!getApps().length) {
    const projectId = process.env.FIREBASE_PROJECT_ID
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')

    if (!projectId || !clientEmail || !privateKey) {
      throw new Error('Firebase Admin configuration is missing.')
    }

    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    })
  }

  return getAuth(getApp())
}

export function verifyFirebaseToken(token) {
  // Also checks token revocation and disabled users.
  return getAdminAuth().verifyIdToken(token, true)
}
