import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import EndorseButton from './EndorseButton.jsx'

const id = '650000000000000000000001'
const response = (count, reelId = id) => ({ ok: true, json: async () => ({ data: { _id: reelId, endorsements: count } }) })
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('EndorseButton', () => {
  it('sends one bodyless PATCH, disables pending clicks and accepts the persisted count', async () => {
    let finish
    const fetchMock = vi.fn(() => new Promise(resolve => { finish = resolve }))
    vi.stubGlobal('fetch', fetchMock)
    render(<EndorseButton reelId={id} initialCount={4} />)
    const button = screen.getByRole('button', { name: /Endorse/ })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(button).toBeDisabled()
    expect(button).toHaveTextContent('Saving')
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(fetchMock.mock.calls[0][0]).toBe(`/api/v2/reels/${id}/endorse`)
    expect(fetchMock.mock.calls[0][1].method).toBe('PATCH')
    expect(fetchMock.mock.calls[0][1]).not.toHaveProperty('body')
    await act(async () => finish(response(5)))
    expect(button).toBeEnabled()
    expect(button).toHaveTextContent('5')
    expect(screen.getByRole('status')).toHaveTextContent('Endorsement saved.')
  })

  it('never lowers the counter from an older response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(3)))
    render(<EndorseButton reelId={id} initialCount={8} />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Endorsement saved.'))
    expect(screen.getByRole('button')).toHaveTextContent('8')
  })

  it('reports network failure, enables the button and never automatically retries', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Network lost'))
    vi.stubGlobal('fetch', fetchMock)
    render(<EndorseButton reelId={id} />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Refresh to check the saved count'))
    expect(screen.getByRole('button')).toBeEnabled()
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('rejects a counter from the wrong reel', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(99, 'another-reel')))
    render(<EndorseButton reelId={id} initialCount={4} />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('invalid counter'))
    expect(screen.getByRole('button')).toHaveTextContent('4')
  })

  it('aborts a pending mutation on unmount and handles its rejection', async () => {
    let reject
    const fetchMock = vi.fn(() => new Promise((resolve, fail) => { reject = fail }))
    vi.stubGlobal('fetch', fetchMock)
    const { unmount } = render(<EndorseButton reelId={id} />)
    fireEvent.click(screen.getByRole('button'))
    const signal = fetchMock.mock.calls[0][1].signal
    unmount()
    expect(signal.aborted).toBe(true)
    await act(async () => reject(new DOMException('Aborted', 'AbortError')))
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})
