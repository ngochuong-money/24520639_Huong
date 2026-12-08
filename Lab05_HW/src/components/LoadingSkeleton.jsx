import styles from '../styles/Page.module.css';

export default function LoadingSkeleton() {
  return (
    <section
      className={styles.skeleton}
      aria-busy="true"
      aria-live="polite"
      aria-label="Loading workspace"
    >
      <p role="status">Loading workspace...</p>

      <div
        className={styles.skeletonLine}
        aria-hidden="true"
      />

      <div
        className={styles.skeletonCard}
        aria-hidden="true"
      />
    </section>
  );
}
