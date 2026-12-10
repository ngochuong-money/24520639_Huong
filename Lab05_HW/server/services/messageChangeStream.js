import Message from '../models/Message.js';

import {
  getPusher,
} from '../config/pusher.js';

import {
  isValidRoom,
} from '../constants/rooms.js';

export async function publishMessage(
  message,
  pusher
) {
  if (
    !message ||
    !message._id ||
    !isValidRoom(message.roomId)
  ) {
    return false;
  }

  const payload = {
    _id: message._id.toString(),
    roomId: message.roomId,
    authorId: message.authorId,
    authorName: message.authorName,
    messageContent: message.messageContent,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
  };

  await pusher.trigger(
    `private-room-${message.roomId}`,
    'new-message',
    payload
  );

  return true;
}

export function startMessageChangeStream({
  model = Message,
  pusher = getPusher(),
} = {}) {
  let stream = null;
  let stopped = false;
  let resumeToken = null;
  let startAtOperationTime = null;
  let wakeRetry = null;

  function waitForRetry(delay) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        wakeRetry = null;
        resolve();
      }, delay);

      wakeRetry = () => {
        clearTimeout(timer);
        wakeRetry = null;
        resolve();
      };
    });
  }

  async function run() {
    let delay = 1000;

    while (!stopped) {
      try {
        if (!resumeToken && !startAtOperationTime) {
          const hello = await model.db.db
            .admin()
            .command({ hello: 1 });

          startAtOperationTime =
            hello.operationTime ??
            hello.$clusterTime?.clusterTime;

          if (!startAtOperationTime) {
            throw new Error(
              'MongoDB operation time unavailable'
            );
          }
        }

        if (stopped) break;

        stream = model.collection.watch(
          [
            {
              $match: {
                operationType: 'insert',
              },
            },
          ],
          resumeToken
            ? { resumeAfter: resumeToken }
            : { startAtOperationTime }
        );

        console.info(
          'Message Change Stream started'
        );

        for await (const change of stream) {
          if (stopped) break;

          await publishMessage(
            change.fullDocument,
            pusher
          );

          resumeToken = change._id;
          delay = 1000;
        }

        if (!stopped) {
          throw new Error(
            'Change Stream closed unexpectedly'
          );
        }
      } catch (error) {
        if (!stopped) {
          console.error(
            'Message stream interrupted:',
            error.code ?? 'UNKNOWN'
          );

          if (error.code === 286) {
            resumeToken = null;
            startAtOperationTime = null;

            console.warn(
              'Resume history lost; clients must reconcile history'
            );
          }
        }
      } finally {
        const current = stream;
        stream = null;

        if (current) {
          await current.close().catch(() => {});
        }
      }

      if (!stopped) {
        await waitForRetry(delay);

        delay = Math.min(
          delay * 2,
          30000
        );
      }
    }
  }

  const worker = run();

  return async function stop() {
    stopped = true;

    wakeRetry?.();

    if (stream) {
      await stream.close().catch(() => {});
    }

    await worker;
  };
}
