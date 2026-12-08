import { useState } from 'react';

import {
  AlertCircle,
  LayoutGrid,
  Clapperboard,
} from 'lucide-react';

import useEvidence from '../hooks/useEvidence.js';

import EvidenceGrid from '../components/EvidenceGrid.jsx';
import ReelFeed from '../components/ReelFeed.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';

import styles from '../styles/Page.module.css';

export default function EvidencePage() {
  const { status, error, retry } = useEvidence();
  const [view, setView] = useState('grid');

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
          Explore source-backed evidence and
          recoil telemetry in an immersive workspace.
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

      {status === 'success' && (
        <>
          <div
            className={styles.viewToolbar}
            role="group"
            aria-label="Evidence display mode"
          >
            <button
              type="button"
              className={styles.viewButton}
              aria-pressed={view === 'grid'}
              onClick={() => setView('grid')}
            >
              <LayoutGrid size={18} aria-hidden="true" />
              Grid
            </button>

            <button
              type="button"
              className={styles.viewButton}
              aria-pressed={view === 'reels'}
              onClick={() => setView('reels')}
            >
              <Clapperboard size={18} aria-hidden="true" />
              Reels
            </button>
          </div>

          {view === 'grid'
            ? <EvidenceGrid />
            : <ReelFeed />}
        </>
      )}
    </section>
  );
}
