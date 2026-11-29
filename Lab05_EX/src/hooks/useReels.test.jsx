import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import useReels from './useReels.js'

const reel = { _id: '650000000000000000000001', title: 'Demo', player: 'Demo creator', description: 'Sample', videoUrl: '/videos/demo-01.mp4', endorsements: 5 }
const response = data => ({ ok: true, json: async () => ({ data }) })
afterEach(() => vi.unstubAllGlobals())

describe('useReels', () => {
  it('loads persisted counters with an abortable GET', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response([reel]))
    vi.stubGlobal('fetch', fetchMock)
    const { result, unmount } = renderHook(() => useReels())
    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.reels).toEqual([reel]))
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v2/reels')
    const signal = fetchMock.mock.calls[0][1].signal
    expect(signal.aborted).toBe(false)
    unmount()
    expect(signal.aborted).toBe(true)
  })

  it.each([
    [[reel, reel]],
    [[{ ...reel, endorsements: -1 }]],
    [[{ ...reel, videoUrl: 'https://invalid.example/video.mp4' }]],
    [null],
  ])('rejects malformed responses: %j', async data => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(data)))
    const { result } = renderHook(() => useReels())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.error).toMatch(/Invalid reel/)
    expect(result.current.reels).toEqual([])
  })

  it('offers an explicit retry after a read failure', async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce(response([]))
    vi.stubGlobal('fetch', fetchMock)
    const { result } = renderHook(() => useReels())
    await waitFor(() => expect(result.current.error).toBe('Offline'))
    act(() => result.current.retry())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.error).toBe('')
    expect(result.current.reels).toEqual([])
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
