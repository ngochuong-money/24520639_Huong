import { createContext, useContext } from 'react';
import type { FeedDelta } from '@s3t/shared';
import type { QueueItem } from './offline.types';

export interface OfflineContextValue {
  ownerId: string;
  items: QueueItem[];
  online: boolean;
  submit: (item: QueueItem) => Promise<void>;
  retry: (item: QueueItem) => Promise<void>;
  discard: (item: QueueItem) => Promise<void>;
  confirm: (requestId: string) => void;
  subscribe: (listener: (delta: FeedDelta) => void) => () => void;
}

export const OfflineContext = createContext<OfflineContextValue | null>(null);

export function useOffline() {
  return useContext(OfflineContext);
}
