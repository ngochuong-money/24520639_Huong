import { verifyFirebaseToken } from '../lib/firebaseAdmin.js'

export function createRequireAuth(verifyToken = verifyFirebaseToken) {
  return async function requireAuth(req, res, next) {
    const match = /^Bearer ([^\s]+)$/i.exec(req.get('authorization') || '')

    if (!match) {
      return res.status(401).json({
        error: {
          code: 'AUTH_REQUIRED',
          message: 'A Firebase Bearer token is required.',
        },
      })
    }

    try {
      const decoded = await verifyToken(match[1])

      if (typeof decoded.uid !== 'string' || !decoded.uid) {
        throw new Error('Missing verified user identity.')
      }

      req.identity = {
        uid: decoded.uid,
        name:
          typeof decoded.name === 'string' && decoded.name.trim()
            ? decoded.name.trim().slice(0, 120)
            : 'Community member',
        role: 'member',
      }

      return next()
    } catch {
      return res.status(401).json({
        error: {
          code: 'INVALID_TOKEN',
          message: 'Your session is invalid or expired. Please sign in again.',
        },
      })
    }
  }
}
