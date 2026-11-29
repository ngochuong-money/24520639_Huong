import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ReelCard from './ReelCard.jsx'

const reel = {
  _id: 'reel-01',
  title: 'Handcam review',
  player: 'Himass',
  description: 'Demonstration video.',
  videoUrl: '/videos/demo-01.mp4',
}

let observerCallback
let observe
let disconnect
let play
let pause

function notifyVisibility(ratio) {
  act(() => {
    observerCallback([
      {
        isIntersecting: ratio > 0,
        intersectionRatio: ratio,
      },
    ])
  })
}

beforeEach(() => {
  observe = vi.fn()
  disconnect = vi.fn()

  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback) {
        observerCallback = callback
      }

      observe = observe
      disconnect = disconnect
    },
  )

  play = vi
    .spyOn(HTMLMediaElement.prototype, 'play')
    .mockResolvedValue(undefined)

  pause = vi
    .spyOn(HTMLMediaElement.prototype, 'pause')
    .mockImplementation(() => {})
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('ReelCard', () => {
  it('keeps a manually paused reel paused when visibility changes', () => {
    const { container } = render(<ReelCard reel={reel} />)
    const video = container.querySelector('video')
    notifyVisibility(0.8)
    fireEvent.play(video)
    vi.spyOn(video, 'paused', 'get').mockReturnValue(false)
    fireEvent.click(screen.getByRole('button', { name: 'Pause video' }))
    notifyVisibility(0.5)
    notifyVisibility(0.9)
    expect(play).toHaveBeenCalledOnce()
    expect(pause).toHaveBeenCalled()
  })

  it('respects reduced motion while allowing manual Play', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })))
    render(<ReelCard reel={reel} />)
    notifyVisibility(1)
    expect(play).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Play video' }))
    expect(play).toHaveBeenCalledOnce()
  })

  it('pauses on a hidden tab and toggles the video mute property', () => {
    const { container } = render(<ReelCard reel={reel} />)
    const video = container.querySelector('video')
    expect(video.muted).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Mute video' }))
    expect(video.muted).toBe(false)
    expect(screen.getByRole('button', { name: 'Mute video' })).toHaveAttribute('aria-pressed', 'false')
    notifyVisibility(1)
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    expect(pause).toHaveBeenCalled()
  })
  it('plays at 75% visibility and pauses below the threshold', () => {
    render(<ReelCard reel={reel} />)

    expect(observe).toHaveBeenCalledOnce()

    notifyVisibility(0.8)
    expect(play).toHaveBeenCalledOnce()

    // Still intersecting, but no longer sufficiently visible.
    notifyVisibility(0.5)
    expect(pause).toHaveBeenCalled()
  })

  it('handles rejected playback with accessible feedback', async () => {
    play.mockRejectedValueOnce(new Error('Autoplay blocked'))

    render(<ReelCard reel={reel} />)
    notifyVisibility(0.8)

    await waitFor(() => {
      expect(screen.getByText(/Automatic playback was blocked/).textContent)
        .toContain('Automatic playback was blocked')
    })

    expect(screen.getByRole('button', { name: 'Play video' })).toBeTruthy()
  })

  it('disconnects the observer and pauses on unmount', () => {
    const { unmount } = render(<ReelCard reel={reel} />)

    unmount()

    expect(disconnect).toHaveBeenCalledOnce()
    expect(pause).toHaveBeenCalled()
  })
})
