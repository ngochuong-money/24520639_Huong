import { useId, useRef } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import ReelCard from '../components/ReelCard.jsx'
import useReels from '../hooks/useReels.js'
import styles from '../components/Reels.module.css'

export default function ReelsPage() {
  const feedRef = useRef(null)
  const helpId = useId()
  const { reels, loading, error, retry } = useReels()

  function moveFeed(direction) {
    const feed = feedRef.current

    if (!feed) return

    const reduceMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

    feed.scrollBy({
      top: direction * feed.clientHeight,
      behavior: reduceMotion ? 'instant' : 'smooth',
    })
  }

  function handlePrevious() {
    moveFeed(-1)
  }

  function handleNext() {
    moveFeed(1)
  }

  function handleKeyDown(event) {
    // Do not intercept arrow keys from buttons or other child controls.
    if (event.target !== event.currentTarget) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveFeed(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveFeed(-1)
    }
  }

  return (
    <section className={styles.page} aria-labelledby="reels-heading">
      <header className={styles.pageHeader}>
        <section>
          <p className={styles.pageEyebrow}>A CLOSER LOOK</p>
          <h1 id="reels-heading">Evidence in motion.</h1>
          <p id={helpId} className={styles.help}>
            Scroll to explore. When the feed is focused, use the Up and Down
            arrow keys. Demo footage is shown below.
          </p>
        </section>

        <nav className={styles.feedControls} aria-label="Reel navigation">
          <button
            type="button"
            className={styles.navigationButton}
            aria-label="Scroll to previous reel"
            onClick={handlePrevious}
          >
            <ArrowUp size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.navigationButton}
            aria-label="Scroll to next reel"
            onClick={handleNext}
          >
            <ArrowDown size={20} aria-hidden="true" />
          </button>
        </nav>
      </header>

      {/* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex -- A focusable scroll region needs its own arrow-key handler; child controls keep their native behavior. */}
      {loading ? (
        <section className={styles.feedState} aria-busy="true">
          <p role="status">Loading reels…</p>
        </section>
      ) : error ? (
        <section className={styles.feedState}>
          <h2>Unable to load reels</h2>
          <p role="alert">{error}</p>
          <button
            type="button"
            className={styles.navigationButton}
            onClick={retry}
          >
            Try again
          </button>
        </section>
      ) : reels.length === 0 ? (
        <section className={styles.feedState}>
          <h2>No reels yet</h2>
          <p>Run the reel seed script to add demonstration records.</p>
        </section>
      ) : (
        <section
          ref={feedRef}
          className={styles.feed}
          aria-label="Vertical video reels"
          aria-describedby={helpId}
          tabIndex={0}
          onKeyDown={handleKeyDown}
        >
          {reels.map((reel) => (
            <ReelCard key={reel._id} reel={reel} rootRef={feedRef} />
          ))}
        </section>
      )}
      {/* eslint-enable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */}
    </section>
  )
}
