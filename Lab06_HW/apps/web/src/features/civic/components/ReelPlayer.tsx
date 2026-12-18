import { useEffect, useId, useRef, useState } from "react";
import type { ReelDto } from "@s3t/shared";
import styles from "../Civic.module.css";

const demoSignal = [
  0.2, 0.4, 0.3, 0.7, 0.5, 0.2,
];

export function ReelPlayer({ reel }: { reel: ReelDto }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const titleId = useId();

  const [signal, setSignal] = useState(0);
  const [mediaError, setMediaError] = useState(false);

  const base = `${import.meta.env.BASE_URL}reels/`;
  const captionKey = reel.mediaKey.replace(/\.mp4$/, ".vtt");

  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    let visible = false;

    function updatePlayback() {
      if (!video) return;

      if (!visible || document.hidden) {
        video.pause();
      } else if (!reducedMotion.matches) {
        void video.play().catch(() => {
          // Native controls remain available.
        });
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;

        visible =
          entry.isIntersecting &&
          entry.intersectionRatio >= 0.6;

        updatePlayback();
      },
      { threshold: [0, 0.6, 1] },
    );

    observer.observe(video);

    function handleMotionChange() {
      if (reducedMotion.matches) {
        video?.pause();
      } else {
        updatePlayback();
      }
    }

    document.addEventListener(
      "visibilitychange",
      updatePlayback,
    );

    reducedMotion.addEventListener(
      "change",
      handleMotionChange,
    );

    return () => {
      observer.disconnect();

      document.removeEventListener(
        "visibilitychange",
        updatePlayback,
      );

      reducedMotion.removeEventListener(
        "change",
        handleMotionChange,
      );

      video.pause();
    };
  }, []);

  return (
    <article
      className={styles.reelCard}
      aria-labelledby={titleId}
    >
      <h2 id={titleId}>{reel.title}</h2>
      <p>Samplelib street-footage demonstration. Telemetry is simulated.</p>

      <video
        ref={videoRef}
        aria-labelledby={titleId}
        className={styles.video}
        src={`${base}${reel.mediaKey}`}
        controls
        muted
        playsInline
        preload="metadata"
        onError={() => setMediaError(true)}
        onTimeUpdate={(event) => {
          const index =
            Math.floor(event.currentTarget.currentTime * 2) %
            demoSignal.length;

          setSignal(demoSignal[index] ?? 0);
        }}
      >
        <track
          kind="captions"
          src={`${base}${captionKey}`}
          srcLang="en"
          label="English"
          default
        />
        Your browser does not support video playback.
      </video>

      {mediaError && (
        <p role="alert">Unable to load this reel.</p>
      )}

      <section className={styles.hud} aria-label="Recoil Telemetry HUD">
        <h3>Recoil Telemetry HUD</h3>
        <p>Simulated demonstration signal</p>

        <label>
          Normalized demo signal
          <meter min={0} max={1} value={signal}>
            {signal}
          </meter>
        </label>

        <small>
          Illustrative telemetry, not verified incident data.
        </small>
      </section>
    </article>
  );
}
