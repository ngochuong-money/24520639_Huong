import { describe, expect, it } from 'vitest'
import { chatReducer, initialChatState, isMessage } from './chatState.js'

const message = {
  _id: 'message-1',
  roomId: 'nasa',
  text: 'Hello',
  senderUid: 'user-1',
  senderName: 'Demo user',
  role: 'member',
  createdAt: '2026-11-29T10:00:00.000Z',
}

describe('chat state', () => {
  it('keeps inputs immutable and returns the same state for an unknown action', () => {
    const state = Object.freeze({ ...initialChatState, messages: Object.freeze([]) })
    const frozenMessage = Object.freeze({ ...message })
    const action = Object.freeze({ type: 'message', message: frozenMessage })
    expect(chatReducer(state, action).messages).toEqual([message])
    expect(state.messages).toEqual([])
    expect(chatReducer(state, { type: 'unknown' })).toBe(state)
    expect(isMessage({ ...message, roomId: 'unknown' }, 'unknown')).toBe(false)
  })
  it('validates messages and rejects another room', () => {
    expect(isMessage(message, 'nasa')).toBe(true)
    expect(isMessage(message, 'notNasa')).toBe(false)
    expect(isMessage({ ...message, _id: '' }, 'nasa')).toBe(false)
  })

  it('deduplicates POST response, live event, and history by _id', () => {
    const live = chatReducer(initialChatState, {
      type: 'message',
      message,
    })

    const result = chatReducer(live, {
      type: 'history',
      messages: [message],
    })

    expect(result.messages).toHaveLength(1)
    expect(initialChatState.messages).toEqual([])
  })

  it('keeps live messages when history arrives later', () => {
    const newer = {
      ...message,
      _id: 'message-2',
      createdAt: '2026-11-29T10:01:00.000Z',
    }

    const live = chatReducer(initialChatState, {
      type: 'message',
      message: newer,
    })

    const result = chatReducer(live, {
      type: 'history',
      messages: [message],
    })

    expect(result.messages.map((item) => item._id))
      .toEqual(['message-1', 'message-2'])
  })
})
