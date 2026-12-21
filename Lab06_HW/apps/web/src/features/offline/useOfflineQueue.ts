import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  getCurrentFirebaseUser,
} from "../auth/auth.service";

import {
  getMutations,
  saveMutation,
  changeFailedMutation,
} from "./offline.db";

import {
  synchronizeQueue,
  type SyncResult,
} from "./offline.service";

import type {
  QueueItem,
} from "./offline.types";

export function useOfflineQueue(
  ownerId: string | null,
  firebaseUid: string,

  onSuccess: (
    result: SyncResult,
    requestId: string,
  ) => void,
) {
  const [items, setItems] = useState<
    QueueItem[]
  >([]);

  const [online, setOnline] = useState(
    navigator.onLine,
  );

  const successRef = useRef(onSuccess);

  const syncRef = useRef<
    (() => Promise<void>) | null
  >(null);

  useEffect(() => {
    successRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    if (!ownerId) return;
    const activeOwner = ownerId;

    const controller = new AbortController();

    const isCurrentOwner = () => {
      try { return !controller.signal.aborted && getCurrentFirebaseUser().uid === firebaseUid; }
      catch { return false; }
    };

    async function refresh() {
      const records = await getMutations(
        activeOwner,
      );

      if (!controller.signal.aborted) {
        setItems(records);
      }
    }

    async function sync() {
      if (!isCurrentOwner()) return;

      await synchronizeQueue({
        ownerId: activeOwner,

        signal: controller.signal,

        isCurrentOwner,

        onChange: refresh,

        onSuccess: (result, requestId) => {
          successRef.current(
            result,
            requestId,
          );
        },
      });
    }

    syncRef.current = sync;

    function handleOnline() {
      setOnline(true);
      void sync().catch(() => undefined);
    }

    function handleOffline() {
      setOnline(false);
    }

    window.addEventListener(
      "online",
      handleOnline,
    );

    window.addEventListener(
      "offline",
      handleOffline,
    );

    void refresh().then(sync).catch(() => undefined);

    const timer = window.setInterval(
      () => {
        void refresh().then(() => navigator.onLine ? sync() : undefined).catch(() => undefined);
      },
      30_000,
    );

    return () => {
      controller.abort();

      window.clearInterval(timer);

      window.removeEventListener(
        "online",
        handleOnline,
      );

      window.removeEventListener(
        "offline",
        handleOffline,
      );

      syncRef.current = null;
    };
  }, [ownerId, firebaseUid]);

  const enqueue = useCallback(
    async (item: QueueItem) => {
      if (!ownerId || item.ownerId !== ownerId) {
        throw new Error("Invalid queue owner");
      }

      await saveMutation(item);

      setItems(
        await getMutations(ownerId),
      );

      void syncRef.current?.().catch(() => undefined);
    },
    [ownerId],
  );

  async function retry(item: QueueItem) {
    if (
      !ownerId ||
      item.ownerId !== ownerId ||
      item.status === "SYNCING"
    ) {
      return;
    }

    await changeFailedMutation(ownerId, item.clientRequestId, true);

    setItems(
      await getMutations(ownerId),
    );

    void syncRef.current?.().catch(() => undefined);
  }

  async function discard(item: QueueItem) {
    if (
      !ownerId ||
      item.ownerId !== ownerId ||
      item.status === "SYNCING"
    ) {
      return;
    }

    await changeFailedMutation(ownerId, item.clientRequestId, false);

    setItems(
      await getMutations(ownerId),
    );
  }

  return {
    items: ownerId
      ? items.filter(
          item => item.ownerId === ownerId,
        )
      : [],

    online,
    enqueue,
    retry,
    discard,
  };
}
