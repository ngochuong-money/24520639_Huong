import {
  useOptimistic,
  useTransition,
} from "react";

import type {
  QueueItem,
} from "./offline.types.js";

export function mergePendingItems(
  current: QueueItem[],
  incoming: QueueItem,
) {
  if (
    current.some(
      item =>
        item.clientRequestId ===
        incoming.clientRequestId,
    )
  ) {
    return current;
  }

  return [...current, incoming];
}

export function useOptimisticFeed(
  persistedItems: QueueItem[],

  enqueue: (
    item: QueueItem,
  ) => Promise<void>,
) {
  const [
    optimisticItems,
    addOptimistic,
  ] = useOptimistic(
    persistedItems,
    mergePendingItems,
  );

  const [isPending, startTransition] =
    useTransition();

  function submit(item: QueueItem): Promise<void> {
    return new Promise((resolve, reject) => {
      startTransition(async () => {
        addOptimistic(item);
        try {
          await enqueue(item);
          resolve();
        } catch (error) {
          reject(error);
        }
      });
    });
  }
  return {
    optimisticItems,
    isPending,
    submit,
  };
}
