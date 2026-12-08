import { SearchX } from 'lucide-react';

import {
  useEvidenceState,
} from '../context/useAppContext.js';

import ReelCard from './ReelCard.jsx';

import styles from './ReelFeed.module.css';

export default function ReelFeed() {
  const {
    evidenceList,
    filterTag,
    filterStage,
  } = useEvidenceState();

  const reels = evidenceList.filter((reel) => {
    const matchesPlayer =
      !filterTag || reel.playerTag === filterTag;

    const matchesStage =
      !filterStage || reel.stage === filterStage;

    return matchesPlayer && matchesStage;
  });

  if (reels.length === 0) {
    return (
      <section className={styles.empty}>
        <SearchX size={44} aria-hidden="true" />
        <h2>No matching reels</h2>
        <p>Change your filters in Grid view.</p>
      </section>
    );
  }

  return (
    <div
      className={styles.feed}
      data-reel-feed
      role="region"
      aria-label="Vertical evidence reels"
      tabIndex={0}
    >
      {reels.map((reel) => (
        <ReelCard
          key={`${reel._id}:${reel.videoUrl ?? ''}`}
          reel={reel}
        />
      ))}
    </div>
  );
}
