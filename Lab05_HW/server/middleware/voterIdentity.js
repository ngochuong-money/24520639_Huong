import {
  randomUUID,
  createHmac,
} from 'node:crypto';

const COOKIE_NAME = 'evidence_voter';

export function requireTrustedOrigin(req, res, next) {
  const origin = req.get('Origin');

  const trustedOrigin =
    process.env.CLIENT_URL ||
    'http://localhost:5173';

  if (origin !== trustedOrigin) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'UNTRUSTED_ORIGIN',
        message: 'Request origin is not allowed',
      },
    });
  }

  next();
}

export function initializeVoterSession(req, res) {
  let voterId = req.signedCookies[COOKIE_NAME];

  if (typeof voterId !== 'string') {
    voterId = randomUUID();

    res.cookie(COOKIE_NAME, voterId, {
      httpOnly: true,
      signed: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 365 * 24 * 60 * 60 * 1000,
      path: '/api/v2',
    });
  }

  res.set('Cache-Control', 'no-store');

  return res.status(200).json({
    success: true,
    data: {
      ready: true,
    },
  });
}

export function requireVoterIdentity(req, res, next) {
  const voterId = req.signedCookies[COOKIE_NAME];

  if (typeof voterId !== 'string') {
    return res.status(401).json({
      success: false,
      error: {
        code: 'VOTER_SESSION_REQUIRED',
        message: 'Initialize voter session first',
      },
    });
  }

  const secret = process.env.VOTER_HASH_SECRET;

  if (!secret) {
    return next(
      new Error('Voter hash secret is not configured')
    );
  }

  req.voterHash = createHmac('sha256', secret)
    .update(`anonymous:${voterId}`)
    .digest('hex');

  next();
}
