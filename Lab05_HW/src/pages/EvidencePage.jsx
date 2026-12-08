import {
  Clapperboard,
  Activity,
  ShieldCheck,
  Film,
} from 'lucide-react';

import {
  useEvidenceState,
} from '../context/useAppContext.js';

import styles from '../styles/Page.module.css';

const features = [
  {
    title: 'Evidence archive',
    description: 'Review handcam and gameplay evidence.',
    icon: Clapperboard,
  },
  {
    title: 'Recoil telemetry',
    description: 'Inspect frame rate and synchronization metrics.',
    icon: Activity,
  },
  {
    title: 'Community appeals',
    description: 'Support evidence-based verification.',
    icon: ShieldCheck,
  },
];

export default function EvidencePage() {
  const { evidenceList } = useEvidenceState();

  return (
    <section className={styles.page} aria-labelledby="page-title">
      <header>
        <p className={styles.eyebrow}>Evidence workspace</p>

        <h1 id="page-title" className={styles.title}>
          Evidence Reels
        </h1>

        <p className={styles.description}>
          Explore evidence, review telemetry and support
          transparent community appeals.
        </p>
      </header>

      <div className={styles.grid}>
        {features.map(({ title, description, icon: Icon }) => (
          <article key={title} className={styles.card}>
            <span className={styles.cardIcon}>
              <Icon size={22} aria-hidden="true" />
            </span>

            <h2>{title}</h2>
            <p>{description}</p>
          </article>
        ))}
      </div>

      <section
        className={styles.workspace}
        aria-labelledby="evidence-heading"
      >
        <div className={styles.emptyState}>
          <Film size={48} aria-hidden="true" />

          <h2 id="evidence-heading">Evidence workspace</h2>

          <p role="status">
            {evidenceList.length === 0
              ? 'No evidence clips available yet.'
              : `${evidenceList.length} evidence clips available.`}
          </p>
        </div>
      </section>
    </section>
  );
}
