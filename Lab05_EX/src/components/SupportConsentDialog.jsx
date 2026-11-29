import { useEffect, useId, useRef } from 'react'
import styles from './SupportConsentDialog.module.css'

export default function SupportConsentDialog({ request, onDecision }) {
  const dialogRef = useRef(null)
  const closingForCleanupRef = useRef(false)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    const previousFocus = document.activeElement

    if (!dialog) return

    closingForCleanupRef.current = false
    try {
      dialog.showModal()
    } catch {
      onDecision(false)
    }

    return () => {
      closingForCleanupRef.current = true
      if (dialog.open) dialog.close()

      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus()
      }
    }
  }, [onDecision])

  function handleCancel(event) {
    event.preventDefault()
    onDecision(false)
  }

  function handleDecline() {
    onDecision(false)
  }

  function handleApprove() {
    onDecision(true)
  }

  function handleClose() {
    // StrictMode closes and reopens the dialog during its effect replay.
    // Ignore cleanup closes, including delayed events after it has reopened.
    if (!closingForCleanupRef.current && !dialogRef.current?.open) {
      onDecision(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={handleCancel}
      onClose={handleClose}
    >
      <header>
        <p className={styles.eyebrow}>APPROVAL REQUIRED</p>
        <h2 id={titleId}>Send this public message?</h2>
        <p id={descriptionId}>
          An assistant proposed the message below. Nothing will be sent unless
          you approve.
        </p>
      </header>

      <dl className={styles.details}>
        <dt>Discussion room</dt>
        <dd>#{request.roomId}</dd>
        <dt>Message</dt>
        <dd className={styles.message}>{request.message}</dd>
      </dl>

      <footer className={styles.actions}>
        <button
          type="button"
          className={styles.cancel}
          onClick={handleDecline}
        >
          Cancel
        </button>

        <button
          type="button"
          className={styles.approve}
          onClick={handleApprove}
        >
          Approve and send
        </button>
      </footer>
    </dialog>
  )
}
