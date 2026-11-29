import { describe, expect, it } from 'vitest'
import { appReducer, initialState } from './appReducer.js'

describe('appReducer', () => {
  it('starts in dark mode', () => {
    expect(initialState.theme).toBe('dark')
  })

  it('toggles without mutating the original state', () => {
    const state = Object.freeze({ theme: 'dark' })

    const next = appReducer(state, { type: 'theme/toggled' })

    expect(next).toEqual({ theme: 'light' })
    expect(state).toEqual({ theme: 'dark' })
  })

  it('toggles back to dark', () => {
    expect(
      appReducer({ theme: 'light' }, { type: 'theme/toggled' }),
    ).toEqual({ theme: 'dark' })
  })

  it('returns the same state for an unknown action', () => {
    expect(appReducer(initialState, { type: 'unknown' })).toBe(initialState)
  })

  it('is deterministic and preserves unrelated state without mutating inputs', () => {
    const state = Object.freeze({ theme: 'dark', other: Object.freeze({ value: 1 }) })
    const action = Object.freeze({ type: 'theme/toggled' })
    const first = appReducer(state, action)
    expect(appReducer(state, action)).toEqual(first)
    expect(first.other).toBe(state.other)
    expect(state.theme).toBe('dark')
    expect(action).toEqual({ type: 'theme/toggled' })
  })
})
