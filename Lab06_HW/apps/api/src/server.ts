import { createApp } from './app.js';

import { env } from './config/env.js';

import {
  connectDatabase,
  disconnectDatabase,
} from './config/database.js';

async function startServer(): Promise<void> {
  if (env.MONGODB_URI.trim()) {
    await connectDatabase(env.MONGODB_URI);
  } else if (env.NODE_ENV === 'production') {
    throw new Error(
      'Database configuration is required in production',
    );
  } else {
    console.info(
      'Development mode: database is not configured',
    );
  }

  const app = createApp({
    clientOrigin: env.CLIENT_ORIGIN,
  });

  const server = app.listen(
    env.PORT,
    '0.0.0.0',
    () => {
      console.info(
        `S3T Pulse API running on port ${env.PORT}`,
      );
    },
  );

  server.once('error', () => {
    console.error('Failed to listen for API requests');
    process.exitCode = 1;
    void disconnectDatabase().catch(() => {
      process.exitCode = 1;
    });
  });

  let shuttingDown = false;

  function shutdown(): void {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;

    server.close(() => {
      void disconnectDatabase()
        .then(() => {
          process.exitCode = 0;
        })
        .catch(() => {
          process.exitCode = 1;
        });
    });
  }

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

void startServer().catch(() => {
  console.error('Failed to start S3T Pulse API');
  process.exitCode = 1;
});
