import {
  getFirebaseAdminAuth,
} from '../config/firebaseAdmin.js';

function unauthorized(res) {
  return res.status(401).json({
    success: false,
    error: {
      code: 'UNAUTHORIZED',
      message: 'A valid Firebase ID token is required',
    },
  });
}

export function createVerifyFirebaseToken(
  verifyToken
) {
  return async function verifyFirebaseToken(
    req,
    res,
    next
  ) {
    const authorization =
      req.get('Authorization') || '';

    const match = authorization.match(
      /^Bearer\s+(\S+)$/i
    );

    if (!match) {
      return unauthorized(res);
    }

    try {
      const decoded = await verifyToken(match[1]);

      if (
        typeof decoded.uid !== 'string' ||
        !decoded.uid
      ) {
        return unauthorized(res);
      }

      req.user = Object.freeze({
        uid: decoded.uid,

        name:
          typeof decoded.name === 'string'
            ? decoded.name.trim().slice(0, 100) ||
              'Community member'
            : 'Community member',

        email:
          typeof decoded.email === 'string'
            ? decoded.email
            : null,
      });

      next();
    } catch (error) {
      const authenticationErrors = new Set([
        'auth/argument-error',
        'auth/invalid-id-token',
        'auth/id-token-expired',
        'auth/id-token-revoked',
        'auth/user-disabled',
        'auth/user-not-found',
      ]);

      if (
        !error.code ||
        authenticationErrors.has(error.code)
      ) {
        return unauthorized(res);
      }

      next(error);
    }
  };
}

const verifyFirebaseToken =
  createVerifyFirebaseToken(
    (token) =>
      getFirebaseAdminAuth().verifyIdToken(
        token,
        true
      )
  );

export default verifyFirebaseToken;
