import { useId, useState } from 'react';

import {
  Send,
  Hash,
  MessageCircle,
  RefreshCw,
} from 'lucide-react';

import useRoomMessages from
  '../hooks/useRoomMessages.js';
import { useChatState, useChatDispatch } from '../context/ChatContext.js';
import useRealtimeRoom from '../hooks/useRealtimeRoom.js';

import styles from './ChatRoom.module.css';

export default function ChatRoom({
  room,
  user,
}) {
  const inputId = useId();

  const [draft, setDraft] = useState('');
  const dispatch = useChatDispatch();
  const { connectionByRoom } = useChatState();
  useRealtimeRoom(room.id, dispatch);
  const connectionStatus = connectionByRoom[room.id] || 'connecting';
  const connectionLabels = {
    connecting: 'Connecting...', connected: 'Connected · Live',
    reconnecting: 'Reconnecting...', disconnected: 'Disconnected', error: 'Connection error',
  };

  const {
    messages,
    loading,
    sending,
    historyError,
    sendError,
    retry,
    sendMessage,
  } = useRoomMessages(room.id, user);

  async function handleSubmit(event) {
    event.preventDefault();

    const success = await sendMessage(draft);

    if (success) {
      setDraft('');
    }
  }

  return (
    <section
      className={styles.chat}
      aria-label={room.name}
    >
      <header className={styles.header}>
        <div className={styles.heading}>
          <Hash size={22} aria-hidden="true" />

          <div>
            <h2>{room.name}</h2>
            <p>{room.description}</p>
            <p role="status" className={styles.connection} data-state={connectionStatus}>
              <span className={styles.connectionDot} aria-hidden="true" />
              {connectionLabels[connectionStatus]}
            </p>
          </div>
        </div>

        <button
          type="button"
          className={styles.refresh}
          onClick={retry}
          disabled={loading}
          aria-label="Refresh message history"
        >
          <RefreshCw
            size={18}
            aria-hidden="true"
          />
        </button>
      </header>

      <div
        className={styles.history}
        tabIndex={0}
        role="region"
        aria-label="Message history"
      >
        {loading && (
          <p role="status">
            Loading messages...
          </p>
        )}

        {historyError && (
          <div className={styles.empty}>
            <p role="alert">{historyError}</p>

            <button
              type="button"
              onClick={retry}
              className={styles.send}
            >
              Try again
            </button>
          </div>
        )}

        {!loading &&
          !historyError &&
          messages.length === 0 && (
            <div className={styles.empty}>
              <MessageCircle
                size={40}
                aria-hidden="true"
              />

              <h3>No messages yet</h3>

              <p>Start the conversation.</p>
            </div>
          )}

        <ol
          className={styles.messages}
          aria-label="Messages"
        >
          {messages.map((message) => {
            const own =
              message.authorId === user.uid;

            return (
              <li
                key={message._id}
                className={
                  own
                    ? styles.ownMessage
                    : styles.message
                }
              >
                <div className={styles.meta}>
                  <strong>
                    {own
                      ? 'You'
                      : message.authorName}
                  </strong>

                  <time
                    dateTime={message.createdAt}
                  >
                    {new Date(
                      message.createdAt
                    ).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>
                </div>

                <p className={styles.bubble}>
                  {message.messageContent}
                </p>
              </li>
            );
          })}
        </ol>
      </div>

      <form
        className={styles.composer}
        onSubmit={handleSubmit}
      >
        <label htmlFor={inputId}>
          Write a message
        </label>

        <textarea
          id={inputId}
          value={draft}
          onChange={(event) =>
            setDraft(event.target.value)
          }
          maxLength={1000}
          rows={2}
          required
          readOnly={sending}
          placeholder="Join the conversation..."
        />

        <div className={styles.composerFooter}>
          <span className={styles.characterCount}>
            {draft.length}/1000
          </span>

          <button
            type="submit"
            className={styles.send}
            disabled={
              sending || !draft.trim()
            }
          >
            <Send
              size={18}
              aria-hidden="true"
            />

            {sending
              ? 'Sending...'
              : 'Send'}
          </button>
        </div>

        <p role="status" className={styles.status}>
          {sendError ||
            (sending
              ? 'Sending message...'
              : '')}
        </p>
      </form>
    </section>
  );
}
