import mongoose from 'mongoose';

import type Pusher from 'pusher';

import { setTimeout as delay } from 'node:timers/promises';

import {
  FEED_CHANNEL,
  FEED_EVENT,
  FEED_RESYNC,
  feedDeltaSchema,
  postIdSchema,
} from '@s3t/shared';

import {
  toPublicPost,
  toPublicStory,
} from './feed.service.js';

export function startFeedWatcher(pusher: Pusher) {
  const database = mongoose.connection.db;

  if (!database) {
    throw new Error('MongoDB connection is required');
  }

  const db = database;

  let stopped = false;

  let current:
    | ReturnType<typeof db.watch>
    | undefined;

  async function run(): Promise<void> {
    while (!stopped) {
      try {
        const stream = db.watch(
          [
            {
              $match: {
                'ns.coll': {
                  $in: ['posts', 'stories'],
                },

                operationType: {
                  $in: [
                    'insert',
                    'update',
                    'replace',
                    'delete',
                  ],
                },
              },
            },
          ],

          {
            fullDocument: 'updateLookup',
            maxAwaitTimeMS: 1000,
          },
        );

        current = stream;

        let ready = false;

        while (!stopped) {
          const change = await stream.tryNext();

          if (!ready && !stopped) {
            await pusher.trigger(
              FEED_CHANNEL,
              FEED_RESYNC,
              {},
            );

            ready = true;
          }

          if (!change || stopped) {
            continue;
          }

          if (
            change.operationType !== 'insert' &&
            change.operationType !== 'update' &&
            change.operationType !== 'replace' &&
            change.operationType !== 'delete'
          ) {
            continue;
          }

          const isPost =
            change.ns.coll === 'posts';

          const id = postIdSchema.parse(
            String(change.documentKey._id),
          );

          const delta =
            change.operationType === 'delete' ||
            !change.fullDocument
              ? {
                  type: isPost
                    ? 'post.remove'
                    : 'story.remove',

                  id,
                }
              : isPost
                ? {
                    type: 'post.upsert',

                    post: toPublicPost(
                      change.fullDocument,
                    ),
                  }
                : {
                    type: 'story.upsert',

                    story: toPublicStory(
                      change.fullDocument,
                    ),
                  };

          await pusher.trigger(
            FEED_CHANNEL,
            FEED_EVENT,
            feedDeltaSchema.parse(delta),
          );
        }
      } catch {
        if (!stopped) {
          console.error(
            'Feed change stream interrupted; reconnecting',
          );
        }
      } finally {
        await current?.close().catch(() => {
          console.error(
            'Unable to close feed change stream',
          );
        });

        current = undefined;
      }

      if (!stopped) {
        await delay(2000);
      }
    }
  }

  const task = run();

  return async function stop(): Promise<void> {
    stopped = true;

    await current?.close().catch(() => undefined);

    await task;
  };
}
