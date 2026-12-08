import { MessagesSquare } from 'lucide-react';

import {
  useChatState,
  useChatDispatch,
} from '../context/useAppContext.js';

import styles from '../styles/Page.module.css';

const rooms = [
  {
    id: 'community-appeal-hub',
    name: 'Community Appeal Hub',
  },
  {
    id: 'hen-ho-nhung-khong-yeu',
    name: 'Hen Ho Nhung Khong Yeu',
  },
];

export default function ChatPage() {
  const { activeRoom } = useChatState();
  const dispatch = useChatDispatch();

  const currentRoom = rooms.find(
    (room) => room.id === activeRoom
  );

  return (
    <section className={styles.page} aria-labelledby="page-title">
      <header>
        <p className={styles.eyebrow}>Community workspace</p>

        <h1 id="page-title" className={styles.title}>
          Community Chat
        </h1>

        <p className={styles.description}>
          Join community discussions and collaborate
          on evidence verification.
        </p>
      </header>

      <section
        className={styles.card}
        aria-labelledby="rooms-heading"
      >
        <h2 id="rooms-heading">Discussion rooms</h2>

        <div className={styles.roomList}>
          {rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              className={styles.roomButton}
              aria-pressed={activeRoom === room.id}
              onClick={() =>
                dispatch({
                  type: 'SET_ACTIVE_ROOM',
                  payload: room.id,
                })
              }
            >
              {room.name}
            </button>
          ))}
        </div>
      </section>

      <section
        className={styles.workspace}
        aria-labelledby="chat-heading"
      >
        <div className={styles.emptyState}>
          <MessagesSquare size={48} aria-hidden="true" />

          <h2 id="chat-heading">{currentRoom?.name}</h2>

          <p role="status">
            Real-time messaging is not connected yet.
          </p>
        </div>
      </section>
    </section>
  );
}
