import { StrictMode } from 'react'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import useEvidenceMcp from './useEvidenceMcp.js'
import { searchEvidence } from '../features/evidence/searchEvidence.js'
import demoClips from '../../public/data/evidence.json'

const originalDescriptor = Object.getOwnPropertyDescriptor(
  document,
  'modelContext',
)
const originalNavigatorDescriptor = Object.getOwnPropertyDescriptor(navigator, 'modelContext')

const clip = {
  _id: 'ev-01',
  title: 'Demo handcam',
  player: 'Himass',
  type: 'Handcam',
  description: 'Demonstration evidence.',
}

function installRegistry() {
  const tools = new Map()

  const api = {
    registerTool: vi.fn(async (tool, { signal }) => {
      if (tools.has(tool.name)) {
        throw new Error('Duplicate tool')
      }

      if (signal.aborted) return

      tools.set(tool.name, tool)

      signal.addEventListener(
        'abort',
        () => {
          if (tools.get(tool.name) === tool) {
            tools.delete(tool.name)
          }
        },
        { once: true },
      )
    }),
  }

  Object.defineProperty(document, 'modelContext', {
    configurable: true,
    value: api,
  })

  return { api, tools }
}

afterEach(() => {
  cleanup()
  if (originalDescriptor) {
    Object.defineProperty(document, 'modelContext', originalDescriptor)
  } else {
    delete document.modelContext
  }
  if (originalNavigatorDescriptor) {
    Object.defineProperty(navigator, 'modelContext', originalNavigatorDescriptor)
  } else {
    delete navigator.modelContext
  }
})

describe('evidence search', () => {
  it('searches the complete demo archive rather than a pagination slice', () => {
    expect(demoClips).toHaveLength(13)
    expect(searchEvidence(demoClips, { player: 'HIMASS' }).total).toBe(7)
    expect(searchEvidence(demoClips, { player: 'tanvuu' }).total).toBe(6)
  })
  it('requires an own player field and exposes only selected public fields', () => {
    const inherited = Object.assign(Object.create({ player: 'Himass' }), { extra: true })
    expect(() => searchEvidence([clip], inherited)).toThrow()
    expect(() => searchEvidence([clip], { player: 'x'.repeat(81) })).toThrow()
    const result = searchEvidence([{ ...clip, internal: { value: 1 } }], { player: 'Himass' })
    expect(Object.keys(result.clips[0]).sort()).toEqual(['_id', 'description', 'player', 'title', 'type'])
  })
  it('matches players without mutating source data', () => {
    const source = Object.freeze([Object.freeze({ ...clip })])

    const result = searchEvidence(source, { player: '  HIM  ' })

    expect(result.total).toBe(1)
    expect(result.clips[0]).not.toBe(source[0])

    result.clips[0].title = 'Changed result'

    expect(source[0].title).toBe('Demo handcam')
  })

  it('returns zero matches and rejects invalid input', () => {
    expect(searchEvidence([clip], { player: 'Unknown' }).total).toBe(0)

    expect(() => searchEvidence([clip], { player: ' ' })).toThrow()
    expect(() => searchEvidence([clip], {
      player: 'Himass',
      extra: true,
    })).toThrow()
  })
})

describe('useEvidenceMcp', () => {
  it('leaves an unsupported browser usable without touching its state', () => {
    Object.defineProperty(document, 'modelContext', { configurable: true, value: undefined })
    Object.defineProperty(navigator, 'modelContext', { configurable: true, value: undefined })
    const { result } = renderHook(() => useEvidenceMcp({ clips: [clip], loading: false, error: '' }))
    expect(result.current).toBe('')
  })

  it('prefers the document API over the navigator fallback', async () => {
    const { tools } = installRegistry()
    const legacy = { registerTool: vi.fn() }
    Object.defineProperty(navigator, 'modelContext', { configurable: true, value: legacy })
    renderHook(() => useEvidenceMcp({ clips: [clip], loading: false, error: '' }))
    await waitFor(() => expect(tools.size).toBe(1))
    expect(legacy.registerTool).not.toHaveBeenCalled()
  })

  it('does not remove a foreign registration after a duplicate-name failure', async () => {
    const { api, tools } = installRegistry()
    const foreign = { name: 'searchEvidenceClips' }
    tools.set(foreign.name, foreign)
    api.unregisterTool = vi.fn()
    const { result, unmount } = renderHook(() => useEvidenceMcp({ clips: [clip], loading: false, error: '' }))
    await waitFor(() => expect(result.current).toBe('Unable to register evidence search.'))
    unmount()
    await act(async () => {})
    expect(tools.get(foreign.name)).toBe(foreign)
    expect(api.unregisterTool).not.toHaveBeenCalled()
  })

  it('serializes delayed legacy registration and cleanup across a rapid remount', async () => {
    Object.defineProperty(document, 'modelContext', { configurable: true, value: undefined })
    const tools = new Map()
    let release
    const gate = new Promise(resolve => { release = resolve })
    const api = {
      registerTool: vi.fn(async tool => {
        await gate
        if (tools.has(tool.name)) throw new Error('Duplicate tool')
        tools.set(tool.name, tool)
      }),
      unregisterTool: vi.fn(async name => { tools.delete(name) }),
    }
    Object.defineProperty(navigator, 'modelContext', { configurable: true, value: api })
    const first = renderHook(() => useEvidenceMcp({ clips: [clip], loading: false, error: '' }))
    await waitFor(() => expect(api.registerTool).toHaveBeenCalledOnce())
    const oldTool = api.registerTool.mock.calls[0][0]
    first.unmount()
    const second = renderHook(() => useEvidenceMcp({ clips: [clip], loading: false, error: '' }))
    await act(async () => release())
    await waitFor(() => expect(api.registerTool).toHaveBeenCalledTimes(2))
    expect(tools.size).toBe(1)
    await expect(oldTool.execute({ player: 'Himass' })).rejects.toThrow('no longer available')
    second.unmount()
    await waitFor(() => expect(tools.size).toBe(0))
    expect(api.unregisterTool).toHaveBeenCalledTimes(2)
  })

  it('rejects search when the current dataset failed to load', async () => {
    const { tools } = installRegistry()
    renderHook(() => useEvidenceMcp({ clips: [], loading: false, error: 'Offline' }))
    await waitFor(() => expect(tools.size).toBe(1))
    await expect(tools.get('searchEvidenceClips').execute({ player: 'Himass' })).rejects.toThrow('Evidence is unavailable')
  })
  it('uses current data without registering again', async () => {
    const { api, tools } = installRegistry()

    const { rerender, unmount } = renderHook(
      ({ clips }) => useEvidenceMcp({ clips, loading: false, error: '' }),
      { initialProps: { clips: [clip] } },
    )

    await waitFor(() => {
      expect(tools.size).toBe(1)
    })

    const tool = tools.get('searchEvidenceClips')

    expect(tool.annotations.readOnlyHint).toBe(true)
    expect((await tool.execute({ player: 'Himass' })).total).toBe(1)

    rerender({
      clips: [{ ...clip, _id: 'ev-02', player: 'TanVuu' }],
    })

    expect((await tool.execute({ player: 'Himass' })).total).toBe(0)
    expect((await tool.execute({ player: 'TanVuu' })).total).toBe(1)
    expect(api.registerTool).toHaveBeenCalledTimes(1)

    unmount()

    await waitFor(() => {
      expect(tools.size).toBe(0)
    })
  })

  it('keeps one active registration under StrictMode', async () => {
    const { tools } = installRegistry()

    function Wrapper({ children }) {
      return <StrictMode>{children}</StrictMode>
    }

    const { unmount } = renderHook(
      () => useEvidenceMcp({ clips: [clip], loading: false, error: '' }),
      { wrapper: Wrapper },
    )

    await waitFor(() => {
      expect(tools.size).toBe(1)
    })

    unmount()

    await waitFor(() => {
      expect(tools.size).toBe(0)
    })
  })

  it('rejects execution while evidence is loading', async () => {
    const { tools } = installRegistry()

    const { unmount } = renderHook(() =>
      useEvidenceMcp({ clips: [], loading: true, error: '' }),
    )

    await waitFor(() => {
      expect(tools.size).toBe(1)
    })

    await expect(
      tools.get('searchEvidenceClips').execute({ player: 'Himass' }),
    ).rejects.toThrow('still loading')

    unmount()
  })

  it('handles registration failure without crashing the page', async () => {
    Object.defineProperty(document, 'modelContext', {
      configurable: true,
      value: {
        registerTool: vi.fn().mockRejectedValue(new Error('Registration failed')),
      },
    })

    const { result, unmount } = renderHook(() =>
      useEvidenceMcp({ clips: [clip], loading: false, error: '' }),
    )

    await act(async () => {})

    await waitFor(() => {
      expect(result.current).toBe('Unable to register evidence search.')
    })

    unmount()
  })
})
