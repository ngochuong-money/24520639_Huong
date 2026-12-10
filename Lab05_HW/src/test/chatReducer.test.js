import {
  describe,
  it,
  expect,
} from 'vitest';

import {
  chatReducer,
  initialChatState,
} from '../context/chatReducer.js';

const roomId = 'community-appeal-hub';

const message = {
  _id: 'message-001',
  roomId,
  messageContent: 'Hello',
  createdAt: '2026-12-10T03:00:00.000Z',
};

function merge(state, messages) {
  return chatReducer(state, {
    type: 'MERGE_MESSAGES',
    payload: {
      roomId,
      messages,
    },
  });
}

describe('Chat reducer', () => {
  it('deduplicates history and live events', () => {
    let state = merge(
      initialChatState,
      [message]
    );

    state = merge(state, [message]);

    expect(
      state.messagesByRoom[roomId]
    ).toHaveLength(1);
  });

  it('preserves live events when history arrives later', () => {
    const live = {
      ...message,
      _id: 'message-002',
      createdAt:
        '2026-12-10T03:01:00.000Z',
    };

    let state = merge(
      initialChatState,
      [live]
    );

    state = merge(state, [message]);

    expect(
      state.messagesByRoom[roomId]
        .map((item) => item._id)
    ).toEqual([
      'message-001',
      'message-002',
    ]);
  });

  it('rejects messages from another room', () => {
    const state = merge(
      initialChatState,
      [
        {
          ...message,
          roomId:
            'hen-ho-nhung-khong-yeu',
        },
      ]
    );

    expect(
      state.messagesByRoom[roomId]
    ).toHaveLength(0);
  });

  it('does not mutate previous state', () => {
    const state = merge(
      initialChatState,
      [message]
    );

    expect(state).not.toBe(initialChatState);

    expect(
      initialChatState.messagesByRoom
    ).toEqual({});
  });
});
