import { AlertCircle } from 'lucide-react';

import useEvidence from '../hooks/useEvidence.js';

import EvidenceGrid from '../components/EvidenceGrid.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';

import styles from '../styles/Page.module.css';

export default function EvidencePage() {
  const { status, error, retry } = useEvidence();

  return (
    <section
      className={styles.page}
      aria-labelledby="page-title"
    >
      <header>
        <p className={styles.eyebrow}>
          Evidence workspace
        </p>

        <h1 id="page-title" className={styles.title}>
          Evidence Reels
        </h1>

        <p className={styles.description}>
          Explore source-backed records, tournament
          stages and telemetry metadata.
        </p>
      </header>

      {status === 'loading' && <LoadingSkeleton />}

      {status === 'error' && (
        <section className={styles.workspace}>
          <div className={styles.emptyState}>
            <AlertCircle size={44} aria-hidden="true" />

            <h2>Unable to load evidence</h2>

            <p role="alert">{error}</p>

            <button
              type="button"
              className={styles.primaryLink}
              onClick={retry}
            >
              Try again
            </button>
          </div>
        </section>
      )}

      {status === 'success' && <EvidenceGrid />}
    </section>
  );
}
