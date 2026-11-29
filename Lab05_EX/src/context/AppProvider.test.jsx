import { Profiler, StrictMode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import AppProvider from './AppProvider.jsx'
import { useAppDispatch, useAppState } from './appContexts.js'

function Controls() {
  const { theme } = useAppState()
  const dispatch = useAppDispatch()
  return <button type="button" onClick={() => dispatch({ type: 'theme/toggled' })}>{theme}</button>
}

describe('AppProvider lifecycle and context boundaries', () => {
  it.each([undefined, 'host-theme'])('restores the previous document theme (%s) after StrictMode cleanup', (previous) => {
    if (previous === undefined) delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = previous
    const { unmount } = render(<StrictMode><AppProvider><Controls /></AppProvider></StrictMode>)
    expect(document.documentElement.dataset.theme).toBe('dark')
    fireEvent.click(screen.getByRole('button', { name: 'dark' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    fireEvent.click(screen.getByRole('button', { name: 'light' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    unmount()
    expect(document.documentElement.dataset.theme).toBe(previous)
    delete document.documentElement.dataset.theme
  })

  it('keeps dispatch identity and skips a dispatch-only consumer when the theme changes', () => {
    const recordRender = vi.fn()
    const recordCommit = vi.fn()
    function DispatchOnly() {
      recordRender(useAppDispatch())
      return null
    }
    render(<AppProvider><Controls /><Profiler id="dispatch-only" onRender={recordCommit}><DispatchOnly /></Profiler></AppProvider>)
    const before = recordRender.mock.calls.length
    const commitsBefore = recordCommit.mock.calls.length
    fireEvent.click(screen.getByRole('button', { name: 'dark' }))
    fireEvent.click(screen.getByRole('button', { name: 'light' }))
    expect(recordRender).toHaveBeenCalledTimes(before)
    expect(recordCommit).toHaveBeenCalledTimes(commitsBefore)
    expect(new Set(recordRender.mock.calls.map(([dispatch]) => dispatch)).size).toBe(1)
  })

  it.each([
    [useAppState, 'useAppState must be used inside AppProvider'],
    [useAppDispatch, 'useAppDispatch must be used inside AppProvider'],
  ])('rejects a hook used without its provider', (useHook, message) => {
    function OutsideProvider() { useHook(); return null }
    expect(() => render(<OutsideProvider />)).toThrow(message)
  })
})
