import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";

import Pusher from "pusher-js";

import {
  FOOTBALL_CHANNEL,
  FOOTBALL_EVENT,
  footballDeltaSchema,
} from "@s3t/shared";

import {
  footballReducer,
  initialFootballState,
} from "./football.reducer";

import {
  getFootballDashboard,
} from "./football.service";

export function useFootball() {
  const [state, dispatch] = useReducer(
    footballReducer,
    initialFootballState,
  );

  const [live, setLive] = useState(false);

  const retryRef =
    useRef<(() => void) | null>(null);

  const retry = useCallback(() => {
    retryRef.current?.();
  }, []);

  useEffect(() => {
    let disposed = false;
    let started = false;

    let request: AbortController | undefined;

    function sync() {
      if (disposed) return;

      started = true;

      request?.abort();

      const controller = new AbortController();

      request = controller;

      dispatch({ type: "SYNC_START" });

      void getFootballDashboard(controller.signal)
        .then(snapshot => {
          if (!controller.signal.aborted) {
            dispatch({
              type: "SYNC_SUCCESS",
              snapshot,
            });
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            dispatch({
              type: "SYNC_ERROR",
              message: "Dashboard synchronization failed",
            });
          }
        });
    }

    retryRef.current = sync;

    const key = import.meta.env.VITE_PUSHER_KEY;
    const cluster =
      import.meta.env.VITE_PUSHER_CLUSTER;

    const pusher =
      key && cluster
        ? new Pusher(key, {
            cluster,
            forceTLS: true,
          })
        : null;

    const channel = pusher?.subscribe(
      FOOTBALL_CHANNEL,
    );

    function onDelta(payload: unknown) {
      const result =
        footballDeltaSchema.safeParse(payload);

      if (result.success && !disposed) {
        dispatch({
          type: "DELTA",
          delta: result.data,
        });
      }
    }

    function onReady() {
      if (disposed) return;

      setLive(true);
      sync();
    }

    function onDisconnected() {
      if (!disposed) setLive(false);
    }

    channel?.bind(
      FOOTBALL_EVENT,
      onDelta,
    );

    channel?.bind(
      "football-resync",
      sync,
    );

    channel?.bind(
      "pusher:subscription_succeeded",
      onReady,
    );

    pusher?.connection.bind(
      "disconnected",
      onDisconnected,
    );

    pusher?.connection.bind(
      "unavailable",
      onDisconnected,
    );

    const fallback = window.setTimeout(() => {
      if (!started) sync();
    }, 3000);

    if (!pusher) {
      queueMicrotask(sync);
    }

    return () => {
      disposed = true;

      request?.abort();

      window.clearTimeout(fallback);

      channel?.unbind_all();

      pusher?.connection.unbind(
        "disconnected",
        onDisconnected,
      );

      pusher?.connection.unbind(
        "unavailable",
        onDisconnected,
      );

      pusher?.unsubscribe(FOOTBALL_CHANNEL);

      pusher?.disconnect();

      retryRef.current = null;
    };
  }, []);

  return {
    state,
    live,
    retry,
  };
}
