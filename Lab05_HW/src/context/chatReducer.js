import { CHAT_ROOMS } from '../constants/rooms.js';

export const ROOM_IDS = Object.freeze(CHAT_ROOMS.map(room => room.id));

export const initialChatState = {
  activeRoom: ROOM_IDS[0],
  messagesByRoom: {},
  connectionByRoom: {},
};

export function chatReducer(state, action) {
  switch (action.type) {
    case 'SET_ACTIVE_ROOM':
      return ROOM_IDS.includes(action.payload)
        ? { ...state, activeRoom: action.payload }
        : state;

    case 'APPEND_MESSAGE': {
      const { roomId, message } = action.payload;
      if (!ROOM_IDS.includes(roomId)) return state;
      if (state.messagesByRoom[roomId]?.some(item => item._id === message._id)) return state;
      return chatReducer(state, {
        type: 'MERGE_MESSAGES',
        payload: { roomId, messages: [{ ...message, roomId, createdAt: message.createdAt ?? '' }] },
      });
    }

    case 'SET_MESSAGES': {
      const { roomId, messages } = action.payload;
      return chatReducer(state, {
        type: 'MERGE_MESSAGES',
        payload: { roomId, messages: [...messages, ...(state.messagesByRoom[roomId] || [])]
          .map(message => ({ ...message, roomId, createdAt: message.createdAt ?? '' })) },
      });
    }

    case 'MERGE_MESSAGES': {
      const {
        roomId,
        messages,
      } = action.payload;

      if (!ROOM_IDS.includes(roomId) || !Array.isArray(messages)) return state;

      const existing =
        state.messagesByRoom[roomId] || [];

      const unique = new Map(
        existing.map(
          (message) => [
            message._id,
            message,
          ]
        )
      );

      for (const message of messages) {
        if (
          typeof message?._id === 'string' &&
          message.roomId === roomId &&
          typeof message.createdAt === 'string'
        ) {
          unique.set(
            message._id,
            message
          );
        }
      }

      const merged = [
        ...unique.values(),
      ].sort(
        (a, b) =>
          (a.createdAt ?? '').localeCompare(
            b.createdAt ?? ''
          ) ||
          a._id.localeCompare(b._id)
      );

      return {
        ...state,

        messagesByRoom: {
          ...state.messagesByRoom,
          [roomId]: merged,
        },
      };
    }

    case 'SET_CONNECTION_STATE': {
      const {
        roomId,
        status,
      } = action.payload;

      if (
        state.connectionByRoom[roomId] ===
        status
      ) {
        return state;
      }

      return {
        ...state,

        connectionByRoom: {
          ...state.connectionByRoom,
          [roomId]: status,
        },
      };
    }

    case 'RESET_CHAT':
      return initialChatState;

    default:
      return state;
  }
}
