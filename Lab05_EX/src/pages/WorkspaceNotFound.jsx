import { Link } from 'react-router'
import styles from '../components/Workspace.module.css'

export default function WorkspaceNotFound() {
  return (
    <section className={styles.hero}>
      <p className={styles.eyebrow}>404 · PAGE NOT FOUND</p>
      <h1>This page is outside the archive.</h1>
      <p className={styles.description}>
        Check the address or return to the evidence workspace.
      </p>
      <Link to="/" className={styles.actionLink}>
        Return to evidence
      </Link>
    </section>
  )
}
