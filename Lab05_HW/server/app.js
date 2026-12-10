import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import evidenceRoutes from './routes/evidenceRoutes.js';
import appealRoutes from './routes/appealRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import pusherRoutes from './routes/pusherRoutes.js';
import cookieParser from 'cookie-parser';
import { initializeVoterSession, requireTrustedOrigin } from './middleware/voterIdentity.js';

const app = express();

app.disable('x-powered-by');
const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (!Number.isInteger(proxyHops) || proxyHops < 0 || proxyHops > 5) {
  throw new Error('TRUST_PROXY_HOPS must be an integer from0 to5');
}
app.set('trust proxy', proxyHops);

app.use(
  cors({
    credentials: true,
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
  })
);

app.use(express.json({ limit: '100kb' }));

app.get('/api/v2/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
    },
  });
});

app.use((req, res, next) => {
  const secret = process.env.VOTER_COOKIE_SECRET;
  if (!secret) return next(new Error('Voter cookie secret is not configured'));
  return cookieParser(secret)(req, res, next);
});

app.get('/api/v2/voter/session', requireTrustedOrigin, initializeVoterSession);
app.use('/api/v2/reels', evidenceRoutes);
app.use('/api/v2/rooms', messageRoutes);
app.use('/api/v2/pusher', pusherRoutes);
app.use('/api/v2/appeals', appealRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Endpoint not found',
    },
  });
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const status = err.status === 400
    ? 400
    : err.status === 413
      ? 413
      : 500;

  const errors = {
    400: {
      code: 'BAD_REQUEST',
      message: 'Invalid request',
    },
    413: {
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Request payload is too large',
    },
    500: {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    },
  };

  return res.status(status).json({
    success: false,
    error: errors[status],
  });
});

export default app;
