import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  clients: [],
}))

vi.mock('pusher-js', () => ({
  default: class {
    constructor() {
      this.handlers = new Map()

      this.channel = {
        bind: vi.fn((event, callback) => {
          this.handlers.set(event, callback)
        }),
        unbind: vi.fn(),
      }

      this.connection = {
        bind: vi.fn(),
        unbind: vi.fn(),
      }

      this.subscribe = vi.fn(() => this.channel)
      this.unsubscribe = vi.fn()
      this.disconnect = vi.fn()

      mocks.clients.push(this)
    }
  },
}))

import useRealtimeRoom from './useRealtimeRoom.js'

const user = {
  uid: 'user-1',
  getIdToken: vi.fn().mockResolvedValue('test-token'),
}

function makeMessage(id = 'message-1') {
  return {
    _id: id,
    roomId: 'nasa',
    text: 'Hello',
    senderUid: 'user-1',
    senderName: 'Test user',
    role: 'member',
    createdAt: '2026-11-29T10:00:00.000Z',
  }
}

beforeEach(() => {
  mocks.clients.length = 0
  vi.stubEnv('VITE_PUSHER_KEY', 'test-key')
  vi.stubEnv('VITE_PUSHER_CLUSTER', 'test-cluster')
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [] }),
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe('useRealtimeRoom', () => {
  it('keeps only one active connection across StrictMode and 20 live messages', () => {
    const { result } = renderHook(() => useRealtimeRoom('nasa', user), { wrapper: StrictMode })
    const active = mocks.clients.filter(client => client.disconnect.mock.calls.length === 0)
    expect(active).toHaveLength(1)
    act(() => {
      for (let index = 0; index < 20; index++) active[0].handlers.get('chat-message')(makeMessage(`message-${index}`))
    })
    expect(result.current.messages).toHaveLength(20)
    expect(mocks.clients.filter(client => client.disconnect.mock.calls.length === 0)).toHaveLength(1)
  })

  it('clears old messages on a room switch and ignores a queued callback from the old channel', () => {
    const { result, rerender } = renderHook(({ roomId }) => useRealtimeRoom(roomId, user), { initialProps: { roomId: 'nasa' } })
    const oldCallback = mocks.clients[0].handlers.get('chat-message')
    act(() => oldCallback(makeMessage()))
    expect(result.current.messages).toHaveLength(1)
    rerender({ roomId: 'notNasa' })
    expect(result.current.messages).toHaveLength(0)
    act(() => oldCallback(makeMessage('queued')))
    expect(result.current.messages).toHaveLength(0)
  })

  it('subscribes before fetching history and merges history with concurrent live events', async () => {
    let finish
    fetch.mockImplementation(() => new Promise(resolve => { finish = resolve }))
    const { result } = renderHook(() => useRealtimeRoom('nasa', user))
    const client = mocks.clients[0]
    expect(fetch).not.toHaveBeenCalled()
    act(() => client.handlers.get('pusher:subscription_succeeded')())
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce())
    act(() => client.handlers.get('chat-message')(makeMessage('live')))
    await act(async () => finish({ ok: true, json: async () => ({ data: [makeMessage('history'), makeMessage('live')] }) }))
    expect(result.current.messages).toHaveLength(2)
    expect(result.current.loading).toBe(false)
    act(() => client.handlers.get('pusher:subscription_succeeded')())
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
  })
  it('receives messages without recreating the connection', () => {
    const { result, unmount } = renderHook(() =>
      useRealtimeRoom('nasa', user),
    )

    const client = mocks.clients[0]

    act(() => {
      client.handlers.get('chat-message')(makeMessage())
      client.handlers.get('chat-message')(makeMessage())
    })

    expect(result.current.messages).toHaveLength(1)
    expect(mocks.clients).toHaveLength(1)

    unmount()
  })

  it('cleans the old subscription when changing rooms', () => {
    const { rerender, unmount } = renderHook(
      ({ roomId }) => useRealtimeRoom(roomId, user),
      { initialProps: { roomId: 'nasa' } },
    )

    const first = mocks.clients[0]

    rerender({ roomId: 'notNasa' })

    expect(first.unsubscribe).toHaveBeenCalledWith('room-nasa')
    expect(first.disconnect).toHaveBeenCalledOnce()
    expect(first.channel.unbind).toHaveBeenCalled()
    expect(mocks.clients[1].subscribe).toHaveBeenCalledWith('room-notNasa')

    unmount()
  })

  it('aborts an obsolete history request on unmount', async () => {
    let requestSignal

    fetch.mockImplementation((url, options) => {
      requestSignal = options.signal

      return new Promise((resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'))
        })
      })
    })

    const { unmount } = renderHook(() =>
      useRealtimeRoom('nasa', user),
    )

    act(() => {
      mocks.clients[0].handlers.get('pusher:subscription_succeeded')()
    })

    await waitFor(() => {
      expect(requestSignal).toBeTruthy()
    })

    unmount()

    expect(requestSignal.aborted).toBe(true)
    expect(mocks.clients[0].disconnect).toHaveBeenCalledOnce()
  })
})
