import {
  useEffect,
  useState,
  useRef,
  useId,
  useCallback,
} from 'react';

import {
  Hash,
  Menu,
  MessageCircle,
} from 'lucide-react';

import {
  useAuthState,
} from '../context/useAuth.js';

import {
  CHAT_ROOMS,
} from '../constants/rooms.js';

import {
  disconnectPusher,
} from '../config/pusher.js';

import ChatProvider from
  '../context/ChatProvider.jsx';
import { useChatState, useChatDispatch } from '../context/ChatContext.js';

import AuthButton from
  '../components/AuthButton.jsx';

import ChatRoom from
  '../components/ChatRoom.jsx';

import styles from './ChatPage.module.css';

function ChatWorkspace({ user }) {
  const drawerId = useId();
  const toggleRef = useRef(null);

  const [drawerOpen, setDrawerOpen] =
    useState(false);

  const { activeRoom: activeRoomId } = useChatState();
  const dispatch = useChatDispatch();

  useEffect(() => {
    return () => disconnectPusher();
  }, []);

  const activeRoom = CHAT_ROOMS.find(
    (room) => room.id === activeRoomId
  );

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);

    if (
      toggleRef.current?.getClientRects()
        .length
    ) {
      toggleRef.current.focus();
    }
  }, []);

  function selectRoom(roomId) {
    dispatch({ type: 'SET_ACTIVE_ROOM', payload: roomId });
    closeDrawer();
  }

  useEffect(() => {
    if (!drawerOpen) return;
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDrawer();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen, closeDrawer]);

  return (
    <div className={styles.container}>
      <div className={styles.workspace}>
        <button
          ref={toggleRef}
          type="button"
          className={styles.drawerToggle}
          aria-expanded={drawerOpen}
          aria-controls={drawerId}
          onClick={() =>
            setDrawerOpen((value) => !value)
          }
        >
          <Menu
            size={20}
            aria-hidden="true"
          />

          Chat rooms
        </button>

        <aside
          id={drawerId}
          className={styles.sidebar}
          data-open={drawerOpen}
          aria-label="Chat room navigation"
        >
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
                  selectRoom(room.id)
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
    </div>
  );
}

export default function ChatPage() {
  const {
    user,
    loading,
  } = useAuthState();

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
          Connect and discuss in real time.
        </p>
      </header>

      {loading ? (
        <p role="status">
          Checking authentication...
        </p>
      ) : !user ? (
        <section
          className={styles.loginPanel}
        >
          <MessageCircle
            size={48}
            aria-hidden="true"
          />

          <h2>Join the community</h2>

          <p>
            Sign in to access live discussions.
          </p>

          <AuthButton />
        </section>
      ) : (
        <ChatProvider key={user.uid}>
          <ChatWorkspace user={user} />
        </ChatProvider>
      )}
    </section>
  );
}
