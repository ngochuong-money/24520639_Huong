import { createApp } from './app.js';

import { env } from './config/env.js';

import {
  connectDatabase,
  disconnectDatabase,
} from './config/database.js';

import {
  createPrismaClient,
  verifyRuntimeDatabasePermissions,
} from './config/postgres.js';

import {
  createFirebaseAdminAuth,
} from './config/firebase-admin.js';

import {
  createIdentityServices,
} from './services/identity.service.js';

import {
  createTokenVerifier,
} from './services/firebase-auth.service.js';

import type {
  PrismaClient,
} from './generated/prisma/client.js';

import { createMediaService } from './services/media.service.js';

import Pusher from 'pusher';
import { startFeedWatcher } from './services/feed-realtime.js';

let stopFeedWatcher: (() => Promise<void>) | undefined;
let prisma: PrismaClient | undefined;

async function disconnectServices():
  Promise<void> {
  await stopFeedWatcher?.();
  stopFeedWatcher = undefined;
  await Promise.all([
    disconnectDatabase(),

    prisma?.$disconnect(),
  ]);
}

async function startServer(): Promise<void> {
  const authConfigured = Boolean(
    env.DATABASE_URL.trim() &&
    env.FIREBASE_PROJECT_ID.trim() &&
    ((env.NODE_ENV === 'test' && process.env.FIREBASE_AUTH_EMULATOR_HOST) ||
      (env.FIREBASE_CLIENT_EMAIL.trim() && env.FIREBASE_PRIVATE_KEY.trim())),
  );

  if (
    env.NODE_ENV === 'production' &&
    (
      !authConfigured ||
      !env.MONGODB_URI.trim()
    )
  ) {
    throw new Error(
      'Production requires complete database and authentication configuration',
    );
  }

  if (env.MONGODB_URI.trim()) {
    await connectDatabase(env.MONGODB_URI);
  }

  const mediaConfigured = Boolean(
    authConfigured &&
    env.MONGODB_URI &&
    env.CLOUDINARY_CLOUD_NAME &&
    env.CLOUDINARY_API_KEY &&
    env.CLOUDINARY_API_SECRET &&
    env.MEDIA_TICKET_SECRET
  );

  if (
    env.NODE_ENV === 'production' &&
    !mediaConfigured
  ) {
    throw new Error(
      'Production media configuration is required',
    );
  }

  const media = mediaConfigured
    ? createMediaService({
        cloudName: env.CLOUDINARY_CLOUD_NAME,
        apiKey: env.CLOUDINARY_API_KEY,
        apiSecret: env.CLOUDINARY_API_SECRET,
        ticketSecret: env.MEDIA_TICKET_SECRET,
      })
    : undefined;


  const pusherConfigured = Boolean(
    env.PUSHER_APP_ID &&
    env.PUSHER_KEY &&
    env.PUSHER_SECRET &&
    env.PUSHER_CLUSTER &&
    env.MONGODB_URI
  );

  if (
    env.NODE_ENV === 'production' &&
    !pusherConfigured
  ) {
    throw new Error('Pusher configuration is required');
  }

  const pusher = pusherConfigured
    ? new Pusher({
        appId: env.PUSHER_APP_ID,
        key: env.PUSHER_KEY,
        secret: env.PUSHER_SECRET,
        cluster: env.PUSHER_CLUSTER,
        useTLS: true,
      })
    : undefined;

  if (pusher) {
    stopFeedWatcher = startFeedWatcher(pusher);
  }


  let app;

  if (authConfigured) {
    prisma = createPrismaClient(
      env.DATABASE_URL,
    );

    await prisma.$connect();
    await verifyRuntimeDatabasePermissions(prisma);

    await prisma.role.findUniqueOrThrow({
      where: {
        name: 'USER',
      },
    });

    console.info('PostgreSQL connected');

    const firebaseAuth =
      createFirebaseAdminAuth({
        projectId: env.FIREBASE_PROJECT_ID,

        clientEmail:
          env.FIREBASE_CLIENT_EMAIL,

        privateKey:
          env.FIREBASE_PRIVATE_KEY,
      });

    app = createApp({
      clientOrigin: env.CLIENT_ORIGIN,
      production: env.NODE_ENV === "production",
      allowedOrigins: env.CORS_ALLOWED_ORIGINS
        ? env.CORS_ALLOWED_ORIGINS.split(",").map(value => value.trim()).filter(Boolean)
        : [env.CLIENT_ORIGIN],
      trustProxyHops: env.TRUST_PROXY_HOPS,
      hstsPreload: env.HSTS_PRELOAD === "true",

      prisma,
      ...(process.env.RENDER_GIT_COMMIT || process.env.RELEASE_SHA ? { release: process.env.RENDER_GIT_COMMIT || process.env.RELEASE_SHA || "" } : {}),
      auth: {
        verifyToken:
          createTokenVerifier(firebaseAuth),

        ...createIdentityServices(prisma),
      },
      ...(media ? { media } : {}),
      ...(pusher ? { pusher } : {}),
    });
  } else {
    console.info(
      'Authentication is not configured',
    );

    app = createApp({
      clientOrigin: env.CLIENT_ORIGIN,
      production: env.NODE_ENV === "production",
      allowedOrigins: env.CORS_ALLOWED_ORIGINS
        ? env.CORS_ALLOWED_ORIGINS.split(",").map(value => value.trim()).filter(Boolean)
        : [env.CLIENT_ORIGIN],
      trustProxyHops: env.TRUST_PROXY_HOPS,
      hstsPreload: env.HSTS_PRELOAD === "true",
    });
  }

  const server = app.listen(
    env.PORT,
    '0.0.0.0',

    () => {
      console.info(
        `S3T Pulse API running on port ${env.PORT}`,
      );
    },
  );

  let shuttingDown = false;

  function shutdown(): void {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;

    server.close(() => {
      void disconnectServices()
        .then(() => {
          process.exitCode = 0;
        })
        .catch(() => {
          process.exitCode = 1;
        });
    });
  }

  server.once('error', () => {
    console.error('Unable to start HTTP server');

    void disconnectServices()
      .finally(() => {
        process.exitCode = 1;
      });
  });

  process.once('SIGINT', shutdown);

  process.once('SIGTERM', shutdown);
}

void startServer().catch(async (error: unknown) => {
  console.error(
    'Failed to start S3T Pulse API:',
    error instanceof Error ? error.message : 'unknown error',
  );

  try {
    await disconnectServices();
  } finally {
    process.exitCode = 1;
  }
});
