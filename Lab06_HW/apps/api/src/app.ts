import express from 'express';
import { configureSecurity } from './middleware/security.middleware.js';
import { createGlobalLimiter } from './middleware/rate-limit.middleware.js';

import { healthRouter } from './routes/health.routes.js';
import { createReadinessRouter } from './routes/readiness.routes.js';
import type { PrismaClient } from './generated/prisma/client.js';

import { createAuthRouter } from './routes/auth.routes.js';

import { createAdminRouter } from './routes/admin.routes.js';

import { errorHandler } from './middleware/error-handler.js';

import { notFound } from './middleware/not-found.js';

import type {
  AuthDependencies,
} from './services/auth.types.js';

import {
  createMediaRouter,
} from './routes/media.routes.js';

import type {
  MediaService,
} from './services/media.service.js';

import type Pusher from 'pusher';
import { createFeedRouter } from './routes/feed.routes.js';

import { createCivicRouter } from './routes/civic.routes.js';

import { createFootballRouter } from './routes/football.routes.js';

import { createAppealRouter } from './routes/appeal.routes.js';

interface AppOptions {
  clientOrigin: string;
  prisma?: PrismaClient;
  release?: string;
  production?: boolean;
  allowedOrigins?: string[];
  trustProxyHops?: number;
  hstsPreload?: boolean;

  auth?: AuthDependencies;
  media?: MediaService;
  pusher?: Pusher;
}

export function createApp(options: AppOptions) {
  const app = express();

  configureSecurity(app, {
    production: options.production ?? false,
    allowedOrigins: options.allowedOrigins ?? [options.clientOrigin],
    trustProxyHops: options.trustProxyHops ?? 0,
    hstsPreload: options.hstsPreload ?? false,
  });
  app.use(createGlobalLimiter());
  app.use(express.json({
    strict: true,
    limit: '100kb',
  }));

  app.use('/api/v2/health', healthRouter);
  app.use('/api/v2/ready', createReadinessRouter(options.prisma, options.release));

  if (options.auth) {
    app.use(
      '/api/v2/auth',
      createAuthRouter(options.auth),
    );

    app.use(
      '/api/v2/admin',
      createAdminRouter(options.auth),
    );
  } else {
    app.use(
      ['/api/v2/auth', '/api/v2/admin'],

      (_request, response) => {
        response.status(503).json({
          success: false,

          error: {
            code: 'AUTH_UNAVAILABLE',

            message:
              'Authentication services are not configured',
          },
        });
      },
    );
  }

  if (options.auth && options.media) {
    app.use(
      '/api/v2/media',

      createMediaRouter(
        options.auth,
        options.media,
      ),
    );
  } else {
    app.use('/api/v2/media', (_request, response) => {
      response.status(503).json({
        success: false,

        error: {
          code: 'MEDIA_UNAVAILABLE',
          message: 'Media service is not configured',
        },
      });
    });
  }

  if (options.auth && options.media) {
    app.use(
      '/api/v2',

      createFeedRouter(
        options.auth,
        options.media,
        options.pusher,
      ),
    );
  } else {
    app.use(
      [
        '/api/v2/posts',
        '/api/v2/stories',
        '/api/v2/realtime/auth',
      ],

      (_request, response) => {
        response.status(503).json({
          success: false,

          error: {
            code: 'FEED_UNAVAILABLE',

            message: 'Feed services are not configured',
          },
        });
      },
    );
  }

  if (options.auth) {
    app.use('/api/v2', createCivicRouter(options.auth, options.pusher));
  } else {
    app.use(['/api/v2/reels', '/api/v2/dossiers', '/api/v2/petition'], (_request, response) => {
      response.status(503).json({ success: false, error: { code: 'CIVIC_UNAVAILABLE', message: 'Civic services are not configured' } });
    });
  }

  if (options.auth) {
    app.use('/api/v2', createFootballRouter(options.auth));
  } else {
    app.use('/api/v2/football', (_request, response) => {
      response.status(503).json({ success: false, error: { code: 'FOOTBALL_UNAVAILABLE', message: 'Football services are not configured' } });
    });
  }

  if (options.auth) app.use('/api/v2', createAppealRouter(options.auth));

  app.use(notFound);

  app.use(errorHandler);

  return app;
}
