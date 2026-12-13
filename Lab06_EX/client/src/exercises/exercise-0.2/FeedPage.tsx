import PostStream from "./components/PostStream";

import { usePusherDelta } from "./hooks/usePusherDelta";

import styles from "./styles/Feed.module.css";

export default function FeedPage() {
  const {
    posts,
    loading,
    error,
    connectionStatus,
  } = usePusherDelta();

  const connectionLabels = {
    connecting: "Connecting...",
    connected: "Live feed connected",
    disconnected: "Disconnected",
    unavailable: "Live updates unavailable",
  };

  return (
    <section className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>
            EVIDENCEHUB COMMUNITY
          </p>

          <h1>Social Evidence Feed</h1>

          <p className={styles.description}>
            Explore community evidence, incident
            reports, and real-time updates.
          </p>
        </div>

        <div
          className={styles.connection}
          role="status"
          data-status={connectionStatus}
        >
          <span
            className={styles.indicator}
            aria-hidden="true"
          />

          {connectionLabels[connectionStatus]}
        </div>
      </header>

      <div className={styles.summary}>
        <span>Community posts</span>

        <strong>{posts.length}</strong>
      </div>

      <PostStream
        posts={posts}
        loading={loading}
        error={error}
      />
    </section>
  );
}
