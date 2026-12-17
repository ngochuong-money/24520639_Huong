import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import {
  healthRouter,
} from './routes/health.routes.js';

import {
  errorHandler,
} from './middleware/error-handler.js';

import {
  notFound,
} from './middleware/not-found.js';

interface AppOptions {
  clientOrigin: string;
}

export function createApp(options: AppOptions) {
  const app = express();

  app.disable('x-powered-by');

  app.use(
    process.env.NODE_ENV === 'production'
      ? helmet()
      : helmet({ strictTransportSecurity: false }),
  );

  app.use(
    cors({
      origin: options.clientOrigin,
      methods: [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS',
      ],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
      ],
    }),
  );

  app.use(express.json({ limit: '100kb' }));

  app.use('/api/v2/health', healthRouter);

  app.use(notFound);

  app.use(errorHandler);

  return app;
}
