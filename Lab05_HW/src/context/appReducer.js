export const initialEvidenceState = {
  evidenceList: [],
  filterTag: '',
  filterStage: '',
  currentPage: 1,
  pageSize: 12,
};

export const initialChatState = {
  activeRoom: 'community-appeal-hub',
  messagesByRoom: {},
};

export const ROOM_IDS = [
  'community-appeal-hub',
  'hen-ho-nhung-khong-yeu',
];

export function themeReducer(state, action) {
  switch (action.type) {
    case 'TOGGLE_THEME':
      return state === 'dark' ? 'light' : 'dark';

    case 'SET_THEME':
      return ['light', 'dark'].includes(action.payload)
        ? action.payload
        : state;

    default:
      return state;
  }
}

export function evidenceReducer(state, action) {
  switch (action.type) {
    case 'SET_EVIDENCE':
      return {
        ...state,
        evidenceList: action.payload,
        currentPage: 1,
      };

    case 'SET_FILTER_TAG':
      return {
        ...state,
        filterTag: action.payload,
        currentPage: 1,
      };

    case 'SET_FILTER_STAGE':
      return {
        ...state,
        filterStage: action.payload,
        currentPage: 1,
      };

    case 'SET_PAGE':
      return Number.isInteger(action.payload)
        && action.payload > 0
        ? { ...state, currentPage: action.payload }
        : state;

    case 'SET_PAGE_SIZE':
      return Number.isInteger(action.payload)
        && action.payload > 0
        ? {
            ...state,
            pageSize: action.payload,
            currentPage: 1,
          }
        : state;

    case 'UPDATE_ENDORSEMENTS': {
      const { reelId, endorsements } = action.payload;
      return {
        ...state,
        evidenceList: state.evidenceList.map(reel => reel._id === reelId
          ? { ...reel, endorsements: Math.max(reel.endorsements ?? 0, endorsements) }
          : reel),
      };
    }

    case 'UPDATE_REEL':
      return {
        ...state,
        evidenceList: state.evidenceList.map((reel) =>
          reel._id === action.payload._id
            ? { ...reel, ...action.payload }
            : reel
        ),
      };

    default:
      return state;
  }
}

function mergeMessages(previous, incoming) {
  const messages = new Map(
    previous.map((message) => [message._id, message])
  );

  incoming.forEach((message) => {
    messages.set(message._id, message);
  });

  return [...messages.values()];
}

export function chatReducer(state, action) {
  switch (action.type) {
    case 'SET_ACTIVE_ROOM':
      return ROOM_IDS.includes(action.payload)
        ? { ...state, activeRoom: action.payload }
        : state;

    case 'SET_MESSAGES': {
      const { roomId, messages } = action.payload;

      if (!ROOM_IDS.includes(roomId)) return state;

      const previous =
        state.messagesByRoom[roomId] ?? [];

      return {
        ...state,
        messagesByRoom: {
          ...state.messagesByRoom,
          [roomId]: mergeMessages(messages, previous),
        },
      };
    }

    case 'APPEND_MESSAGE': {
      const { roomId, message } = action.payload;

      if (!ROOM_IDS.includes(roomId)) return state;

      const previous =
        state.messagesByRoom[roomId] ?? [];

      if (previous.some((item) => item._id === message._id)) {
        return state;
      }

      return {
        ...state,
        messagesByRoom: {
          ...state.messagesByRoom,
          [roomId]: [...previous, message],
        },
      };
    }

    default:
      return state;
  }
}
