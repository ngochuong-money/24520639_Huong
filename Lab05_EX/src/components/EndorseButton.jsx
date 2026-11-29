import { useEffect, useId, useRef, useState } from 'react'
import { ThumbsUp } from 'lucide-react'
import styles from './Reels.module.css'

export default function EndorseButton({ reelId, initialCount = 0 }) {
  const feedbackId = useId()
  const [count, setCount] = useState(initialCount)
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState('')

  const requestRef = useRef(null)

  useEffect(() => {
    return () => {
      requestRef.current?.abort()
      requestRef.current = null
    }
  }, [])

  async function handleEndorse() {
    // Ref prevents duplicate requests before the next React render.
    if (requestRef.current) return

    const controller = new AbortController()
    requestRef.current = controller

    setPending(true)
    setFeedback('')

    try {
      const response = await fetch(`/api/v2/reels/${reelId}/endorse`, {
        method: 'PATCH',
        signal: controller.signal,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error?.message || 'Unable to endorse this reel.')
      }

      const nextCount = result.data?.endorsements

      if (
        result.data?._id !== reelId ||
        !Number.isSafeInteger(nextCount) ||
        nextCount < 0
      ) {
        throw new Error('The server returned an invalid counter.')
      }

      if (controller.signal.aborted) return

      // This counter only increases. Older responses cannot lower it.
      setCount((previous) => Math.max(previous, nextCount))
      setFeedback('Endorsement saved.')
    } catch (error) {
      if (controller.signal.aborted || error.name === 'AbortError') return

      setFeedback(
        `${error.message} Refresh to check the saved count before trying again.`,
      )
    } finally {
      if (
        !controller.signal.aborted &&
        requestRef.current === controller
      ) {
        requestRef.current = null
        setPending(false)
      }
    }
  }

  return (
    <section className={styles.endorsement} aria-label="Reel endorsements">
      <button
        type="button"
        className={styles.controlButton}
        disabled={pending}
        aria-describedby={feedbackId}
        onClick={handleEndorse}
      >
        <ThumbsUp size={19} aria-hidden="true" />
        <span>{pending ? 'Saving…' : 'Endorse'}</span>
        <span className={styles.endorseCount}>{count}</span>
      </button>

      <p
        id={feedbackId}
        className={styles.endorseFeedback}
        role="status"
        aria-atomic="true"
      >
        {feedback}
      </p>
    </section>
  )
}
