import { Link } from 'react-router';
import { FileQuestion } from 'lucide-react';

import styles from '../styles/Page.module.css';

export default function NotFoundPage() {
  return (
    <section
      className={styles.workspace}
      aria-labelledby="not-found-title"
    >
      <div className={styles.emptyState}>
        <FileQuestion size={56} aria-hidden="true" />

        <p className={styles.eyebrow}>Error 404</p>

        <h1 id="not-found-title" className={styles.title}>
          Page not found
        </h1>

        <p>
          The page you are looking for does not exist.
        </p>

        <Link to="/reels" className={styles.primaryLink}>
          Back to Evidence Reels
        </Link>
      </div>
    </section>
  );
}
