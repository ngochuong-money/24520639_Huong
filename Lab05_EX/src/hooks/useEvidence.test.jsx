import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import useEvidence from './useEvidence.js'

const clip = { _id: 'ev-01', title: 'Demo', player: 'Himass', type: 'Handcam', description: 'Demo record' }
const response = (data, status = 200) => ({ ok: status === 200, status, json: async () => data })
afterEach(() => vi.unstubAllGlobals())

describe('useEvidence demo data lifecycle', () => {
  it('loads validated records from the public demo file with an abort signal', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response([clip]))
    vi.stubGlobal('fetch', fetchMock)
    const { result, unmount } = renderHook(() => useEvidence())
    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.clips).toEqual([clip]))
    expect(result.current.error).toBe('')
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe(`${import.meta.env.BASE_URL}data/evidence.json`)
    expect(options.signal.aborted).toBe(false)
    unmount()
    expect(options.signal.aborted).toBe(true)
  })

  it.each([
    [null],
    [[clip, clip]],
    [[{ ...clip, _id: ' ' }]],
    [[{ ...clip, title: 5 }]],
    [[null]],
  ])('rejects malformed or duplicate demo data: %j', async (data) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(data)))
    const { result } = renderHook(() => useEvidence())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.clips).toEqual([])
    expect(result.current.error).toMatch(/Invalid/)
  })

  it('retries an HTTP failure and returns to loading before succeeding', async () => {
    let resolveRetry
    const fetchMock = vi.fn().mockResolvedValueOnce(response(null, 503))
      .mockImplementationOnce(() => new Promise((resolve) => { resolveRetry = resolve }))
    vi.stubGlobal('fetch', fetchMock)
    const { result } = renderHook(() => useEvidence())
    await waitFor(() => expect(result.current.error).toBe('Unable to load evidence (503).'))
    const firstSignal = fetchMock.mock.calls[0][1].signal
    act(() => result.current.retry())
    expect(result.current.loading).toBe(true)
    expect(result.current.error).toBe('')
    expect(firstSignal.aborted).toBe(true)
    await act(async () => resolveRetry(response([clip])))
    expect(result.current.clips).toEqual([clip])
    expect(result.current.loading).toBe(false)
  })

  it('ignores an obsolete response after retry, even if the transport resolves after abort', async () => {
    let resolveFirst
    const fetchMock = vi.fn()
      .mockImplementationOnce(() => new Promise((resolve) => { resolveFirst = resolve }))
      .mockResolvedValueOnce(response([clip]))
    vi.stubGlobal('fetch', fetchMock)
    const { result } = renderHook(() => useEvidence())
    act(() => result.current.retry())
    await waitFor(() => expect(result.current.clips).toEqual([clip]))
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true)
    await act(async () => resolveFirst(response([{ ...clip, title: 'Obsolete' }])))
    expect(result.current.clips).toEqual([clip])
    expect(result.current.error).toBe('')
  })
})
