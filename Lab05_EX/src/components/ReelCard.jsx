import { useEffect, useId, useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import styles from './Reels.module.css'
import EndorseButton from './EndorseButton.jsx'

export default function ReelCard({ reel, rootRef }) {
  const titleId = useId()
  const feedbackId = useId()

  const cardRef = useRef(null)
  const videoRef = useRef(null)

  const visibleRef = useRef(false)
  const userPausedRef = useRef(false)
  const reducedMotionRef = useRef(false)
  const playAttemptRef = useRef(0)

  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [feedback, setFeedback] = useState('')
  const [hasMediaError, setHasMediaError] = useState(false)

  useEffect(() => {
    const card = cardRef.current
    const video = videoRef.current

    if (!card || !video) return

    const motionQuery = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    )

    function pauseVideo() {
      playAttemptRef.current += 1
      video.pause()
    }

    function startAutomaticPlayback() {
      const attempt = ++playAttemptRef.current

      async function playVideo() {
        try {
          await video.play()

          if (attempt === playAttemptRef.current) {
            setFeedback('')
          }
        } catch (error) {
          if (
            attempt !== playAttemptRef.current ||
            error.name === 'AbortError'
          ) {
            return
          }

          setFeedback('Automatic playback was blocked. Press Play to watch.')
        }
      }

      void playVideo()
    }

    function syncPlayback() {
      if (
        !visibleRef.current ||
        document.hidden ||
        userPausedRef.current ||
        reducedMotionRef.current
      ) {
        pauseVideo()
        return
      }

      startAutomaticPlayback()
    }

    function handleMotionChange() {
      reducedMotionRef.current = motionQuery?.matches ?? false
      syncPlayback()
    }

    function handleVisibilityChange() {
      syncPlayback()
    }

    reducedMotionRef.current = motionQuery?.matches ?? false

    const observer = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current =
          entry.isIntersecting && entry.intersectionRatio >= 0.75

        syncPlayback()
      },
      {
        root: rootRef?.current ?? null,
        threshold: [0, 0.75],
      },
    )

    observer.observe(card)
    motionQuery?.addEventListener('change', handleMotionChange)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      observer.disconnect()
      motionQuery?.removeEventListener('change', handleMotionChange)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      visibleRef.current = false
      pauseVideo()
    }
  }, [reel.videoUrl, rootRef])

  async function handlePlaybackToggle() {
    const video = videoRef.current

    if (!video || hasMediaError) return

    if (!video.paused) {
      userPausedRef.current = true
      playAttemptRef.current += 1
      video.pause()
      return
    }

    userPausedRef.current = false
    const attempt = ++playAttemptRef.current

    try {
      await video.play()

      if (attempt === playAttemptRef.current) {
        setFeedback('')
      }
    } catch (error) {
      if (
        attempt !== playAttemptRef.current ||
        error.name === 'AbortError'
      ) {
        return
      }

      setFeedback('Unable to play this video. Please check the video file.')
    }
  }

  function handleMuteToggle() {
    setIsMuted((previous) => !previous)
  }

  function handlePlay() {
    setIsPlaying(true)
  }

  function handlePause() {
    setIsPlaying(false)
  }

  function handleMediaError() {
    playAttemptRef.current += 1
    setHasMediaError(true)
    setIsPlaying(false)
    setFeedback('Video unavailable. Check that the local MP4 file exists.')
  }

  return (
    <article
      ref={cardRef}
      className={styles.reel}
      aria-labelledby={titleId}
    >
      {/* eslint-disable-next-line jsx-a11y/media-has-caption -- Demo transcripts were not supplied; add verified captions for speech before the final audit. */}
      <video
        ref={videoRef}
        className={styles.video}
        src={reel.videoUrl}
        aria-label={`${reel.title} — ${reel.player}`}
        aria-describedby={feedbackId}
        muted={isMuted}
        loop
        playsInline
        preload="metadata"
        onPlay={handlePlay}
        onPause={handlePause}
        onError={handleMediaError}
      />

      <header className={styles.topBar}>
        <span className={styles.demoBadge}>Demo video</span>
        <span className={styles.playerBadge}>{reel.player}</span>
      </header>

      <footer className={styles.caption}>
        <p className={styles.eyebrow}>EVIDENCE REEL</p>
        <h2 id={titleId}>{reel.title}</h2>
        <p className={styles.description}>{reel.description}</p>

        <section className={styles.controls} aria-label="Video controls">
          <button
            type="button"
            className={styles.controlButton}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            disabled={hasMediaError}
            onClick={handlePlaybackToggle}
          >
            {isPlaying ? (
              <Pause size={20} aria-hidden="true" />
            ) : (
              <Play size={20} aria-hidden="true" />
            )}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            className={styles.controlButton}
            aria-label="Mute video"
            aria-pressed={isMuted}
            disabled={hasMediaError}
            onClick={handleMuteToggle}
          >
            {isMuted ? (
              <VolumeX size={20} aria-hidden="true" />
            ) : (
              <Volume2 size={20} aria-hidden="true" />
            )}
            <span>{isMuted ? 'Muted' : 'Sound on'}</span>
          </button>
        </section>

        <EndorseButton reelId={reel._id} initialCount={reel.endorsements} />

        <p
          id={feedbackId}
          className={styles.feedback}
          role="status"
          aria-atomic="true"
        >
          {feedback}
        </p>
      </footer>
    </article>
  )
}
