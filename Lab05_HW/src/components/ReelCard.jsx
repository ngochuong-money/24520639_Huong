import { memo, useId } from 'react';

import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Film,
  ExternalLink,
} from 'lucide-react';

import useReelPlayback from '../hooks/useReelPlayback.js';
import RecoilTelemetryHud from './RecoilTelemetryHud.jsx';
import EndorseButton from './EndorseButton.jsx';

import styles from './ReelCard.module.css';

const ReelCard = memo(function ReelCard({ reel }) {
  const titleId = useId();
  const playback = useReelPlayback(reel.videoUrl);

  return (
    <article
      ref={playback.cardRef}
      className={styles.reel}
      aria-labelledby={titleId}
    >
      <div className={styles.media}>
        {reel.videoUrl ? (
          <video
            ref={playback.videoRef}
            className={styles.video}
            src={reel.videoUrl}
            poster={reel.thumbnailUrl || undefined}
            muted={playback.muted}
            playsInline
            loop
            preload="metadata"
            onPlay={playback.onPlay}
            onPause={playback.onPause}
            onError={playback.onError}
            aria-label={reel.title}
          >
            <track kind="captions" src={reel.captionsUrl || undefined} srcLang="en" label="Captions" />
          </video>
        ) : (
          <div className={styles.unavailable}>
            <Film size={48} aria-hidden="true" />
            <p>Original video unavailable</p>
          </div>
        )}

        <header className={styles.reelHeader}>
          <p>
            {reel.playerTag} · {reel.stage}
          </p>

          <h2 id={titleId}>{reel.title}</h2>
        </header>

        {reel.videoUrl && (
          <div className={styles.controls}>
            <button
              type="button"
              className={styles.control}
              aria-label={
                playback.playing
                  ? 'Pause video'
                  : 'Play video'
              }
              onClick={playback.togglePlayback}
            >
              {playback.playing
                ? <Pause aria-hidden="true" />
                : <Play aria-hidden="true" />}
            </button>

            <button
              type="button"
              className={styles.control}
              aria-label="Mute video"
              aria-pressed={playback.muted}
              onClick={playback.toggleMute}
            >
              {playback.muted
                ? <VolumeX aria-hidden="true" />
                : <Volume2 aria-hidden="true" />}
            </button>
          </div>
        )}

        {playback.playbackError && (
          <p
            role="status"
            className={styles.playbackError}
          >
            {playback.playbackError}
          </p>
        )}
      </div>

      <div className={styles.details}>
        <RecoilTelemetryHud reel={reel} />
        <EndorseButton reelId={reel._id} endorsements={reel.endorsements ?? 0} />

        <a
          className={styles.sourceLink}
          href={reel.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`View source for ${reel.title} (opens in a new tab)`}
        >
          View evidence source
          <ExternalLink size={16} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
});

export default ReelCard;
