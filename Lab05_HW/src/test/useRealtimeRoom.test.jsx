/* @vitest-environment jsdom */

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest';

import {
  renderHook,
  cleanup,
  act,
} from '@testing-library/react';

import useRealtimeRoom from
  '../hooks/useRealtimeRoom.js';

const mocks = vi.hoisted(() => {
  const handlers = new Map();

  const channel = {
    subscribed: false,

    bind: vi.fn((event, callback) => {
      handlers.set(event, callback);
    }),

    unbind: vi.fn((event, callback) => {
      if (
        handlers.get(event) === callback
      ) {
        handlers.delete(event);
      }
    }),
  };

  const connection = {
    bind: vi.fn(),
    unbind: vi.fn(),
  };

  const client = {
    subscribe: vi.fn(() => channel),
    unsubscribe: vi.fn(),
    connection,
  };

  return {
    handlers,
    channel,
    client,
    getPusherClient: vi.fn(() => client),
  };
});

vi.mock('../config/firebase.js', () => ({
  auth: {
    currentUser: {
      uid: 'test-user',
      getIdToken: vi.fn(
        async () => 'test-token'
      ),
    },
  },
}));

vi.mock('../config/pusher.js', () => ({
  getPusherClient: mocks.getPusherClient,
}));

const roomA = 'community-appeal-hub';
const roomB = 'hen-ho-nhung-khong-yeu';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.handlers.clear();

  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => ({
        success: true,
        data: [],
      }),
    }))
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Realtime room lifecycle', () => {
  it('subscribes to the active room', () => {
    renderHook(() =>
      useRealtimeRoom(roomA, vi.fn())
    );

    expect(
      mocks.client.subscribe
    ).toHaveBeenCalledWith(
      `private-room-${roomA}`
    );
  });

  it('does not resubscribe across 20 messages', () => {
    const dispatch = vi.fn();

    const { rerender } = renderHook(
      () => useRealtimeRoom(
        roomA,
        dispatch
      )
    );

    for (let i = 0; i < 20; i++) {
      act(() => {
        mocks.handlers
          .get('new-message')({
            _id: `message-${i}`,
            roomId: roomA,
          });
      });

      rerender();
    }

    expect(
      mocks.client.subscribe
    ).toHaveBeenCalledTimes(1);

    expect(
      mocks.getPusherClient
    ).toHaveBeenCalledTimes(1);
  });

  it('ignores events from another room', () => {
    const dispatch = vi.fn();

    renderHook(() =>
      useRealtimeRoom(roomA, dispatch)
    );

    dispatch.mockClear();

    act(() => {
      mocks.handlers
        .get('new-message')({
          _id: 'wrong-room-message',
          roomId: roomB,
        });
    });

    expect(dispatch).not.toHaveBeenCalled();
  });

  it('cleans the old subscription on room switch', () => {
    const dispatch = vi.fn();

    const { rerender } = renderHook(
      ({ roomId }) =>
        useRealtimeRoom(roomId, dispatch),

      {
        initialProps: {
          roomId: roomA,
        },
      }
    );

    rerender({
      roomId: roomB,
    });

    expect(
      mocks.client.unsubscribe
    ).toHaveBeenCalledWith(
      `private-room-${roomA}`
    );

    expect(
      mocks.client.subscribe
    ).toHaveBeenLastCalledWith(
      `private-room-${roomB}`
    );
  });

  it('cleans listeners on unmount', () => {
    const dispatch = vi.fn();

    const { unmount } = renderHook(
      () => useRealtimeRoom(
        roomA,
        dispatch
      )
    );

    unmount();

    expect(
      mocks.channel.unbind
    ).toHaveBeenCalledTimes(3);

    expect(
      mocks.client.connection.unbind
    ).toHaveBeenCalledTimes(1);

    expect(
      mocks.client.unsubscribe
    ).toHaveBeenCalledWith(
      `private-room-${roomA}`
    );

    expect(
      mocks.handlers.size
    ).toBe(0);
  });
});
