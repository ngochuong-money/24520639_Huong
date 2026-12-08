import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

export default function useReelPlayback(videoUrl) {
  const videoRef = useRef(null);
  const cardRef = useRef(null);

  const visibleRef = useRef(false);
  const manualPauseRef = useRef(false);
  const generationRef = useRef(0);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [playbackError, setPlaybackError] = useState('');

  const pauseVideo = useCallback(() => {
    generationRef.current += 1;
    videoRef.current?.pause();
  }, []);

  const playVideo = useCallback(async () => {
    const video = videoRef.current;

    if (!video) return;

    const generation = ++generationRef.current;

    try {
      await video.play();

      if (generation !== generationRef.current) {
        if (document.hidden || !visibleRef.current || manualPauseRef.current) video.pause();
        return;
      }

      if (document.hidden || !visibleRef.current) {
        video.pause();
        return;
      }

      setPlaybackError('');
    } catch (error) {
      if (
        generation !== generationRef.current ||
        error.name === 'AbortError'
      ) {
        return;
      }

      setPlaybackError(
        'Playback unavailable. Press Play to retry.'
      );
    }
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    const card = cardRef.current;

    if (!video || !card || !videoUrl) return;

    manualPauseRef.current = false;
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');

    function handleMotionChange() {
      if (motion?.matches) pauseVideo();
    }
    motion?.addEventListener('change', handleMotionChange);

    function handleVisibility() {
      if (document.hidden) {
        pauseVideo();
      } else if (
        visibleRef.current &&
        !manualPauseRef.current && !motion?.matches
      ) {
        void playVideo();
      }
    }

    document.addEventListener(
      'visibilitychange',
      handleVisibility
    );

    let observer;

    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        ([entry]) => {
          const isVisible =
            entry.isIntersecting &&
            entry.intersectionRatio >= 0.75;

          visibleRef.current = isVisible;

          if (!isVisible) {
            pauseVideo();
            return;
          }

          if (
            !document.hidden &&
            !manualPauseRef.current && !motion?.matches
          ) {
            void playVideo();
          }
        },
        {
          root: card.closest('[data-reel-feed]'),
          threshold: [0, 0.75, 1],
        }
      );

      observer.observe(card);
    } else {
      visibleRef.current = true;
    }

    return () => {
      observer?.disconnect();
      motion?.removeEventListener('change', handleMotionChange);

      document.removeEventListener(
        'visibilitychange',
        handleVisibility
      );

      visibleRef.current = false;
      generationRef.current += 1;
      video.pause();
    };
  }, [videoUrl, playVideo, pauseVideo]);

  function togglePlayback() {
    const video = videoRef.current;

    if (!video) return;

    if (!video.paused) {
      manualPauseRef.current = true;
      pauseVideo();
    } else {
      manualPauseRef.current = false;
      void playVideo();
    }
  }

  function toggleMute() {
    setMuted((previous) => !previous);
  }

  return {
    videoRef,
    cardRef,
    playing,
    muted,
    playbackError,
    togglePlayback,
    toggleMute,
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onError: () => {
      setPlaying(false);
      setPlaybackError('Video could not be loaded.');
    },
  };
}
