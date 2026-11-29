import { useEffect, useId, useRef, useState } from 'react'
import { LogIn, LogOut, Send } from 'lucide-react'
import { useAuth } from '../context/authContext.js'
import { ROOMS } from '../features/chat/chatState.js'
import { postMessage } from '../features/chat/chatApi.js'
import useRealtimeRoom from '../hooks/useRealtimeRoom.js'
import useSupportMessageMcp from '../hooks/useSupportMessageMcp.js'
import SupportConsentDialog from '../components/SupportConsentDialog.jsx'
import styles from '../components/Chat.module.css'

const formatter = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
})

function ChatRoom({ roomId, user }) {
  const { messages, loading, error, connection, acceptMessage } =
    useRealtimeRoom(roomId, user)

  const { request, decide, registrationError } = useSupportMessageMcp({
    user,
    roomId,
    onMessage: acceptMessage,
  })

  const inputId = useId()
  const errorId = useId()
  const sendControllerRef = useRef(null)

  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(false)
  const [sendError, setSendError] = useState('')

  const text = draft.trim()
  const validationError =
    draft.length > 2000 ? 'Use no more than 2000 characters.' : ''

  const canSend =
    Boolean(text) &&
    !validationError &&
    !pending &&
    connection === 'connected'

  useEffect(() => {
    return () => sendControllerRef.current?.abort()
  }, [])

  function handleDraftChange(event) {
    setDraft(event.target.value)
    setSendError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!canSend || sendControllerRef.current) return

    const controller = new AbortController()
    sendControllerRef.current = controller
    setPending(true)
    setSendError('')

    try {
      const message = await postMessage(
        roomId,
        user,
        controller.signal,
        text,
      )

      if (controller.signal.aborted) return

      acceptMessage(message)
      setDraft('')
    } catch (error) {
      if (controller.signal.aborted || error.name === 'AbortError') return

      setSendError(
        `${error.message} Your draft was kept. Check the conversation before retrying.`,
      )
    } finally {
      if (!controller.signal.aborted) {
        sendControllerRef.current = null
        setPending(false)
      }
    }
  }

  return (
    <section className={styles.room} aria-label={`${roomId} conversation`}>
      <header className={styles.roomHeader}>
        <h2>#{roomId}</h2>
        <p role="status">Connection: {connection}</p>
      </header>

      {error && <p className={styles.error} role="alert">{error}</p>}

      <section className={styles.history} aria-label="Message history">
        {loading && <p role="status">Loading message history…</p>}

        {!loading && !error && messages.length === 0 && (
          <p className={styles.empty}>No messages yet. Start the conversation.</p>
        )}

        {/* Do not put the whole history in an aria-live region. */}
        <ol className={styles.messages}>
          {messages.map((message) => (
            <li key={message._id}>
              <article
                className={`${styles.message} ${
                  message.senderUid === user.uid ? styles.own : ''
                }`}
              >
                <header className={styles.messageMeta}>
                  <strong>{message.senderName}</strong>
                  <time dateTime={message.createdAt}>
                    {formatter.format(new Date(message.createdAt))}
                  </time>
                </header>
                <p>{message.text}</p>
              </article>
            </li>
          ))}
        </ol>
      </section>

      <p className={styles.count} role="status" aria-atomic="true">
        {messages.length} messages in this room.
      </p>

      <form className={styles.composer} onSubmit={handleSubmit}>
        <label htmlFor={inputId}>Your message</label>
        <textarea
          id={inputId}
          value={draft}
          rows={3}
          disabled={pending}
          aria-invalid={Boolean(validationError)}
          aria-describedby={errorId}
          onChange={handleDraftChange}
          placeholder="Share your perspective…"
        />

        <p id={errorId} className={styles.error} aria-live="polite">
          {validationError || sendError}
        </p>

        <footer className={styles.composerFooter}>
          <span>{draft.length}/2000 characters</span>
          <button type="submit" className={styles.primaryButton} disabled={!canSend}>
            <Send size={17} aria-hidden="true" />
            {pending ? 'Sending…' : 'Send message'}
          </button>
        </footer>
      </form>

      {registrationError && (
        <p className={styles.error} role="status">
          {registrationError} You can still use the message composer.
        </p>
      )}

      {request && (
        <SupportConsentDialog
          key={request.id}
          request={request}
          onDecision={decide}
        />
      )}
    </section>
  )
}

export default function ChatPage() {
  const { user, loading, pending, error, configured, login, logout } = useAuth()
  const [roomId, setRoomId] = useState(ROOMS[0].id)
  const selectId = useId()

  function handleRoomChange(event) {
    setRoomId(event.target.value)
  }

  return (
    <section className={styles.page} aria-labelledby="chat-heading">
      <header className={styles.pageHeader}>
        <p className={styles.eyebrow}>COMMUNITY CONVERSATIONS</p>
        <h1 id="chat-heading">A place for every perspective.</h1>
        <p>Public discussion rooms for evidence, context, and conversation.</p>
      </header>

      <section className={styles.authBar} aria-label="Authentication">
        <p>
          {loading
            ? 'Checking your session…'
            : user
              ? `Signed in as ${user.displayName || 'Community member'}`
              : 'Sign in to join a room.'}
        </p>

        <button
          type="button"
          className={styles.primaryButton}
          disabled={loading || pending || !configured}
          onClick={user ? logout : login}
        >
          {user ? (
            <LogOut size={17} aria-hidden="true" />
          ) : (
            <LogIn size={17} aria-hidden="true" />
          )}
          {pending ? 'Please wait…' : user ? 'Sign out' : 'Continue with Google'}
        </button>
      </section>

      {error && <p role="alert" className={styles.error}>{error}</p>}

      {user && !loading ? (
        <>
          <label className={styles.roomSelector} htmlFor={selectId}>
            Discussion room
            <select id={selectId} value={roomId} onChange={handleRoomChange}>
              {ROOMS.map((room) => (
                <option key={room.id} value={room.id}>{room.label}</option>
              ))}
            </select>
          </label>

          <ChatRoom key={`${user.uid}:${roomId}`} roomId={roomId} user={user} />
        </>
      ) : (
        <section className={styles.welcome}>
          <h2>Join the conversation</h2>
          <p>Your messages will appear here after signing in and choosing a room.</p>
        </section>
      )}
    </section>
  )
}
