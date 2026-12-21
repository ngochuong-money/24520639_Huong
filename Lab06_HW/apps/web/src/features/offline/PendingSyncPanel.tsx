import type {
  QueueItem,
} from "./offline.types";

import styles from "./Offline.module.css";

interface Props {
  items: QueueItem[];
  online: boolean;

  onRetry: (
    item: QueueItem,
  ) => Promise<void>;

  onDiscard: (
    item: QueueItem,
  ) => Promise<void>;
}

const labels = {
  POST_CREATE: "Evidence submission",
  STORY_CREATE: "Story submission",
  POST_LIKE: "Like interaction",
};

export default function PendingSyncPanel({
  items,
  online,
  onRetry,
  onDiscard,
}: Props) {
  if (online && items.length === 0) {
    return null;
  }

  return (
    <section
      className={styles.panel}
      aria-labelledby="pending-sync-title"
    >
      <h2 id="pending-sync-title">
        Synchronization
      </h2>

      <p role="status">
        {online
          ? "Online"
          : "Offline mode"}

        {" · "}

        {items.length} queued
      </p>

      {items.map(item => (
        <article
          key={item.clientRequestId}
          className={styles.item}
        >
          <h3>{labels[item.kind]}</h3>
          {item.kind === 'POST_CREATE' && <p>{item.payload.text}</p>}
          {item.kind === 'STORY_CREATE' && <p>{item.payload.caption}</p>}

          <p>
            {item.status === "PENDING"
              ? "Pending Sync"
              : item.status === "SYNCING"
                ? "Synchronizing..."
                : "Synchronization failed"}
          </p>

          {item.error && (
            <p>{item.error}</p>
          )}

          {item.status === "FAILED" && (
            <div className={styles.actions}>
              <button
                type="button"
                onClick={() =>
                  void onRetry(item)
                }
              >
                Retry
              </button>

              <button
                type="button"
                onClick={() =>
                  void onDiscard(item)
                }
              >
                Discard
              </button>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
