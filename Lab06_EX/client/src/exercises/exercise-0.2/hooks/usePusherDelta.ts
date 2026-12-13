import { useEffect, useState } from "react";

import {
  createPusherClient,
  pusherConfigured,
  FEED_CHANNEL,
  POST_CREATED_EVENT,
} from "../services/pusher";

import { fetchPosts } from "../services/feed.service";

import { postSchema } from "../schemas/post.schema";

import { mergePosts } from "../utils/feed.utils";

import type {
  FeedState,
  ConnectionStatus,
} from "../types/post.types";

export function usePusherDelta() {
  const [feed, setFeed] = useState<FeedState>({
    posts: [],
    loading: true,
    error: null,
  });

  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>(pusherConfigured ? "connecting" : "unavailable");

  useEffect(() => {
    const controller = new AbortController();

    let historyRequested = false;

    async function loadHistory() {
      if (historyRequested) return;

      historyRequested = true;

      try {
        const history = await fetchPosts(
          controller.signal
        );

        if (controller.signal.aborted) return;

        setFeed((previous) => ({
          ...previous,
          posts: mergePosts(
            previous.posts,
            history
          ),
          loading: false,
          error: null,
        }));
      } catch {
        if (controller.signal.aborted) {
          return;
        }

        setFeed((previous) => ({
          ...previous,
          loading: false,
          error: "Unable to load the evidence feed.",
        }));
      }
    }

    function handlePostCreated(payload: unknown) {
      if (controller.signal.aborted) return;

      const result = postSchema.safeParse(payload);

      if (!result.success) return;

      setFeed((previous) => ({
        ...previous,
        posts: mergePosts(
          previous.posts,
          [result.data]
        ),
      }));
    }

    const pusher = createPusherClient();
    if (!pusher) {
      void loadHistory();

      return () => {
        controller.abort();
      };
    }

    const channel = pusher.subscribe(
      FEED_CHANNEL
    );

    function handleSubscriptionSucceeded() {
      if (controller.signal.aborted) return;

      setConnectionStatus("connected");

      void loadHistory();
    }

    function handleSubscriptionError() {
      if (controller.signal.aborted) return;

      setConnectionStatus("unavailable");

      void loadHistory();
    }

    function handleConnectionState({
      current,
    }: {
      current: string;
    }) {
      if (controller.signal.aborted) return;

      if (current === "connecting") {
        setConnectionStatus("connecting");
      } else if (
        current === "disconnected"
      ) {
        setConnectionStatus("disconnected");
      } else if (
        current === "unavailable" ||
        current === "failed"
      ) {
        setConnectionStatus("unavailable");

        void loadHistory();
      }
    }

    channel.bind(
      POST_CREATED_EVENT,
      handlePostCreated
    );

    channel.bind(
      "pusher:subscription_succeeded",
      handleSubscriptionSucceeded
    );

    channel.bind(
      "pusher:subscription_error",
      handleSubscriptionError
    );

    pusher.connection.bind(
      "state_change",
      handleConnectionState
    );

    const fallbackTimer = window.setTimeout(
      () => {
        void loadHistory();
      },
      5000
    );

    return () => {
      controller.abort();

      window.clearTimeout(fallbackTimer);

      channel.unbind_all();

      pusher.connection.unbind(
        "state_change",
        handleConnectionState
      );

      pusher.unsubscribe(FEED_CHANNEL);

      pusher.disconnect();
    };
  }, []);

  return {
    ...feed,
    connectionStatus,
  };
}
