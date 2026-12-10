import {
  randomUUID,
  createHmac,
} from 'node:crypto';

const COOKIE_NAME = 'evidence_voter';

function refererOrigin(referer) {
  try {
    return new URL(referer).origin;
  } catch {
    return undefined;
  }
}

// Browsers omit Origin on same-origin GET requests. Behind the Vercel
// /api proxy the frontend and API share one origin, so fall back to the
// browser-controlled Sec-Fetch-Site and Referer headers in that case.
function isTrustedRequest(req, trustedOrigin) {
  const origin = req.get('Origin');

  if (origin) {
    return origin === trustedOrigin;
  }

  const referer = req.get('Referer');

  if (referer) {
    return refererOrigin(referer) === trustedOrigin;
  }

  return req.get('Sec-Fetch-Site') === 'same-origin';
}

export function requireTrustedOrigin(req, res, next) {
  const trustedOrigin =
    process.env.CLIENT_URL ||
    'http://localhost:5173';

  if (!isTrustedRequest(req, trustedOrigin)) {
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
