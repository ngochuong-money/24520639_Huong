import styles from './Workspace.module.css'

export default function WorkspaceSkeleton() {
  return (
    <section aria-busy="true" aria-live="polite" aria-label="Loading workspace">
      <p role="status">Loading workspace…</p>
      <span className={styles.skeletonHero} aria-hidden="true" />
      <span className={styles.skeletonPanel} aria-hidden="true" />
    </section>
  )
}
