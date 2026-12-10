import 'dotenv/config';
import app from './app.js';
import AppealDraft from './models/AppealDraft.js';
import AppealSignature from './models/AppealSignature.js';
import Message from './models/Message.js';
import { initializeFirebaseAdmin } from './config/firebaseAdmin.js';
import { getPusher } from './config/pusher.js';
import { startMessageChangeStream } from './services/messageChangeStream.js';
import {
  connectDatabase,
  disconnectDatabase,
} from './config/database.js';

const port = Number(process.env.PORT || 5000);
let stopMessageStream = null;

async function startServer() {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  await connectDatabase();
  initializeFirebaseAdmin();
  await Message.init();
  await Message.createIndexes();
  console.info('Firebase Admin and Message indexes initialized');
  await AppealDraft.init();
  await AppealDraft.createIndexes();
  console.info('AppealDraft indexes initialized');
  await AppealSignature.init();
  await AppealSignature.createIndexes();
  console.info('AppealSignature indexes initialized');
  getPusher();
  stopMessageStream = startMessageChangeStream();

  const server = app.listen(port, '0.0.0.0', () => {
    console.info(`Server running at http://localhost:${port}`);
  });

  let shuttingDown = false;

  function shutdown() {
    if (shuttingDown) return;

    shuttingDown = true;

    server.close(async () => {
      try {
        await stopMessageStream?.();
        await disconnectDatabase();
        process.exitCode = 0;
      } catch {
        process.exitCode = 1;
      }
    });
  }

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  server.on('error', async () => {
    console.error('Server failed to listen');

    try {
      await stopMessageStream?.();
      await disconnectDatabase();
    } catch {
      console.error('Database shutdown failed');
    } finally {
      process.exitCode = 1;
    }
  });
}

startServer().catch(async () => {
  console.error(
    'Server startup failed. Check database and environment configuration.'
  );

  try {
    await stopMessageStream?.();
    await disconnectDatabase();
  } catch {
    console.error('Database shutdown failed');
  } finally {
    process.exitCode = 1;
  }
});
