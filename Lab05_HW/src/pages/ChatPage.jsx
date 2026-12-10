import { useChatState, useChatDispatch } from '../context/useAppContext.js';

import {
  Hash,
  ShieldCheck,
  MessageCircle,
} from 'lucide-react';

import {
  useAuthState,
} from '../context/useAuth.js';

import {
  CHAT_ROOMS,
} from '../constants/rooms.js';

import AuthButton from
  '../components/AuthButton.jsx';

import ChatRoom from
  '../components/ChatRoom.jsx';

import styles from './ChatPage.module.css';

export default function ChatPage() {
  const {
    user,
    loading,
  } = useAuthState();

  const { activeRoom: activeRoomId } = useChatState();
  const dispatch = useChatDispatch();

  const activeRoom = CHAT_ROOMS.find(
    (room) => room.id === activeRoomId
  );

  return (
    <section
      className={styles.page}
      aria-labelledby="chat-page-title"
    >
      <header className={styles.header}>
        <p className={styles.eyebrow}>
          Community workspace
        </p>

        <h1 id="chat-page-title">
          Community Chat
        </h1>

        <p>
          Connect with the community through
          authenticated discussion rooms.
        </p>
      </header>

      {loading ? (
        <p role="status">
          Checking authentication...
        </p>
      ) : !user ? (
        <section className={styles.loginPanel}>
          <MessageCircle
            size={48}
            aria-hidden="true"
          />

          <h2>Join the community</h2>

          <p>
            Sign in with Google to read and
            send messages.
          </p>

          <AuthButton />

          <div className={styles.security}>
            <ShieldCheck
              size={18}
              aria-hidden="true"
            />

            Firebase authenticated access
          </div>
        </section>
      ) : (
        <div className={styles.workspace}>
          <aside className={styles.sidebar}>
            <h2>Chat rooms</h2>

            <div
              role="group"
              aria-label="Select chat room"
              className={styles.roomList}
            >
              {CHAT_ROOMS.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  className={styles.roomButton}
                  aria-pressed={
                    activeRoomId === room.id
                  }
                  onClick={() =>
                    dispatch({ type: 'SET_ACTIVE_ROOM', payload: room.id })
                  }
                >
                  <Hash
                    size={18}
                    aria-hidden="true"
                  />

                  <span>{room.name}</span>
                </button>
              ))}
            </div>
          </aside>

          <ChatRoom
            key={`${user.uid}:${activeRoomId}`}
            room={activeRoom}
            user={user}
          />
        </div>
      )}
    </section>
  );
}
