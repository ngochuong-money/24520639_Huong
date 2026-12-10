import { rateLimit } from 'express-rate-limit';

export function createEvidenceRateLimiter() {
  return rateLimit({
    windowMs: 60_000,
    limit: 100,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler(req, res) {
      return res.status(429).json({ success: false, error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many evidence requests. Try again later.',
      } });
    },
  });
}
export const evidenceRateLimiter = createEvidenceRateLimiter();
