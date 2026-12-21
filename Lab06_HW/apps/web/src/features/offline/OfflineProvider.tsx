import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { feedDeltaSchema, type FeedDelta } from '@s3t/shared';
import { useAuth } from '../auth/auth.context';
import { OfflineContext } from './offline.context';
import { useOfflineQueue } from './useOfflineQueue';
import { useOptimisticFeed } from './useOptimisticFeed';
import type { SyncResult } from './offline.service';

function AccountQueue({ ownerId, firebaseUid, children }: { ownerId: string; firebaseUid: string; children: ReactNode }) {
  const listeners = useRef(new Set<(delta: FeedDelta) => void>());
  const channel = useRef<BroadcastChannel | null>(null);
  const [confirmed, setConfirmed] = useState<ReadonlySet<string>>(new Set());
  const confirm = useCallback((requestId: string) => {
    setConfirmed(previous => previous.has(requestId) ? previous : new Set([...previous, requestId].slice(-500)));
  }, []);
  const dispatch = useCallback((delta: FeedDelta) => {
    for (const listener of listeners.current) listener(delta);
  }, []);
  const subscribe = useCallback((listener: (delta: FeedDelta) => void) => {
    listeners.current.add(listener);
    return () => { listeners.current.delete(listener); };
  }, []);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const current = new BroadcastChannel('s3t-offline-results-' + ownerId);
    channel.current = current;
    current.onmessage = event => {
      const parsed = feedDeltaSchema.safeParse(event.data);
      if (parsed.success) dispatch(parsed.data);
    };
    return () => {
      channel.current = null;
      current.close();
    };
  }, [ownerId, dispatch]);

  const onSuccess = useCallback((result: SyncResult) => {
    const deltas: FeedDelta[] = result.kind === 'STORY_CREATE'
      ? [{ type: 'story.upsert', story: result.story }]
      : [{ type: 'post.upsert', post: result.post }, { type: 'viewer.upsert', viewer: result.viewer }];
    for (const delta of deltas) {
      dispatch(delta);
      channel.current?.postMessage(delta);
    }
  }, [dispatch]);

  const queue = useOfflineQueue(ownerId, firebaseUid, onSuccess);
  const optimistic = useOptimisticFeed(queue.items, queue.enqueue);

  return (
    <OfflineContext.Provider value={{
      ownerId,
      items: optimistic.optimisticItems.filter(item => item.kind === 'POST_LIKE' || !confirmed.has(item.clientRequestId)),
      confirm,
      online: queue.online,
      submit: optimistic.submit,
      retry: queue.retry,
      discard: queue.discard,
      subscribe,
    }}>
      {children}
    </OfflineContext.Provider>
  );
}

export default function OfflineProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  if (auth.status !== 'authenticated') return children;
  return <AccountQueue key={auth.user.id} ownerId={auth.user.id} firebaseUid={auth.firebaseUid}>{children}</AccountQueue>;
}
