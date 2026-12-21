import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';

import Pusher from 'pusher-js';
import { useOffline } from '../features/offline/offline.context';

import {
  FEED_CHANNEL,
  FEED_EVENT,
  FEED_RESYNC,
  privateFeedChannel,
  feedDeltaSchema,
} from '@s3t/shared';

import type {
  FeedDelta,
  Storyline,
} from '@s3t/shared';

import {
  getFeed,
  authorizeChannel,
} from '../features/justice/feed.service';

import {
  feedReducer,
  initialFeedState,
} from '../features/justice/feed.reducer';

export function useFeed(
  ownerId: string | null,
  focusId?: string,
  storyline: Storyline = 'JUSTICE',
) {
  const [state, dispatch] = useReducer(
    feedReducer,
    initialFeedState,
  );

  const [live, setLive] = useState(false);
  const offline = useOffline();
  const subscribe = offline?.subscribe;
  const confirm = offline?.confirm;

  const retryRef = useRef<(() => void) | null>(
    null,
  );

  const apply = useCallback(
    (delta: FeedDelta) => {
      if (delta.type === 'story.upsert' && delta.story.storyline !== storyline) return;
      const requestId = delta.type === 'post.upsert' ? delta.post.clientRequestId : delta.type === 'story.upsert' ? delta.story.clientRequestId : undefined;
      if (requestId) confirm?.(requestId);
      dispatch({
        type: 'DELTA',
        delta,
      });
    },
    [storyline, confirm],
  );

  useEffect(() => subscribe?.(apply), [subscribe, apply]);

  const retry = useCallback(() => {
    retryRef.current?.();
  }, []);

  useEffect(() => {
    const lifecycle = new AbortController();

    let request: AbortController | undefined;

    let started = false;

    function sync(): void {
      if (lifecycle.signal.aborted) {
        return;
      }

      started = true;

      request?.abort();

      const controller =
        new AbortController();

      request = controller;

      dispatch({
        type: 'SYNC_START',
      });

      void getFeed(
        Boolean(ownerId),
        controller.signal,
        focusId,
        storyline,
      )
        .then((snapshot) => {
          if (!controller.signal.aborted) {
            dispatch({
              type: 'SYNC_SUCCESS',
              snapshot,
            });
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            dispatch({
              type: 'SYNC_ERROR',

              message:
                'Unable to synchronize the evidence feed.',
            });
          }
        });
    }

    retryRef.current = sync;

    const key = import.meta.env.VITE_PUSHER_KEY;

    const cluster =
      import.meta.env.VITE_PUSHER_CLUSTER;

    if (!key || !cluster) {
      queueMicrotask(sync);

      return () => {
        lifecycle.abort();
        request?.abort();
        retryRef.current = null;
      };
    }

    const pusher = new Pusher(key, {
      cluster,
      forceTLS: true,

      channelAuthorization: {
        customHandler: (
          params,
          callback,
        ) => {
          void authorizeChannel(
            params.socketId,
            params.channelName,
            lifecycle.signal,
          )
            .then((data) => {
              callback(null, data);
            })
            .catch((error: unknown) => {
              callback(
                error instanceof Error
                  ? error
                  : new Error(
                      'Channel authorization failed',
                    ),

                null,
              );
            });
        },
      },
    });

    let publicReady = false;

    let privateReady = !ownerId;

    let connectionSynced = false;

    const channel = pusher.subscribe(
      FEED_CHANNEL,
    );

    const privateChannel = ownerId
      ? pusher.subscribe(
          privateFeedChannel(ownerId),
        )
      : null;

    function onReady(): void {
      if (
        publicReady &&
        privateReady &&
        !connectionSynced
      ) {
        connectionSynced = true;

        setLive(true);

        sync();
      }
    }

    function onPublicReady(): void {
      publicReady = true;

      onReady();
    }

    function onPrivateReady(): void {
      privateReady = true;

      onReady();
    }

    function onPublicDelta(
      payload: unknown,
    ): void {
      const parsed =
        feedDeltaSchema.safeParse(payload);

      if (
        !parsed.success ||
        parsed.data.type === 'viewer.upsert'
      ) {
        return;
      }

      // Keep each storyline's Stories separate so one cannot
      // displace the other's bounded snapshot.
      if (
        parsed.data.type === 'story.upsert' &&
        parsed.data.story.storyline !== storyline
      ) {
        return;
      }

      apply(parsed.data);
    }

    function onPrivateDelta(
      payload: unknown,
    ): void {
      const parsed =
        feedDeltaSchema.safeParse(payload);

      if (
        parsed.success &&
        parsed.data.type === 'viewer.upsert'
      ) {
        apply(parsed.data);
      }
    }

    function onResync(): void {
      if (publicReady && privateReady) {
        sync();
      }
    }

    function onConnectionChange(
      value: unknown,
    ): void {
      if (
        typeof value === 'object' &&
        value !== null &&
        'current' in value &&
        value.current !== 'connected'
      ) {
        publicReady = false;
        privateReady = !ownerId;
        connectionSynced = false;

        setLive(false);
      }
    }

    function onSubscriptionError(): void {
      setLive(false);

      if (!started) {
        sync();
      }
    }

    channel.bind(FEED_EVENT, onPublicDelta);

    channel.bind(FEED_RESYNC, onResync);

    channel.bind(
      'pusher:subscription_succeeded',
      onPublicReady,
    );

    channel.bind(
      'pusher:subscription_error',
      onSubscriptionError,
    );

    privateChannel?.bind(
      FEED_EVENT,
      onPrivateDelta,
    );

    privateChannel?.bind(
      'pusher:subscription_succeeded',
      onPrivateReady,
    );

    privateChannel?.bind(
      'pusher:subscription_error',
      onSubscriptionError,
    );

    pusher.connection.bind(
      'state_change',
      onConnectionChange,
    );

    const fallback = window.setTimeout(() => {
      if (!started) {
        sync();
      }
    }, 3000);

    return () => {
      lifecycle.abort();

      request?.abort();

      window.clearTimeout(fallback);

      channel.unbind_all();

      privateChannel?.unbind_all();

      pusher.connection.unbind(
        'state_change',
        onConnectionChange,
      );

      pusher.unsubscribe(FEED_CHANNEL);

      if (ownerId) {
        pusher.unsubscribe(
          privateFeedChannel(ownerId),
        );
      }

      pusher.disconnect();

      retryRef.current = null;
    };
  }, [ownerId, focusId, storyline, apply]);

  return {
    state,
    live,
    apply,
    retry,
  };
}
