import { useCallback, useEffect, useState } from 'react'

export default function useReels() {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({
    reels: [],
    loading: true,
    error: '',
  })

  const retry = useCallback(() => {
    setResult({ reels: [], loading: true, error: '' })
    setAttempt((previous) => previous + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const response = await fetch('/api/v2/reels', {
          signal: controller.signal,
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error?.message || 'Unable to load reels.')
        }

        if (!Array.isArray(result.data)) {
          throw new Error('Invalid reel response.')
        }

        const ids = new Set()

        for (const reel of result.data) {
          if (
            !reel ||
            typeof reel._id !== 'string' ||
            ids.has(reel._id) ||
            !['title', 'player', 'description', 'videoUrl'].every(
              (field) => typeof reel[field] === 'string',
            ) ||
            !/^\/videos\/[a-zA-Z0-9_-]+\.mp4$/.test(reel.videoUrl) ||
            !Number.isSafeInteger(reel.endorsements) ||
            reel.endorsements < 0
          ) {
            throw new Error('Invalid reel record.')
          }

          ids.add(reel._id)
        }

        if (controller.signal.aborted) return

        setResult({ reels: result.data, loading: false, error: '' })
      } catch (error) {
        if (controller.signal.aborted || error.name === 'AbortError') return

        setResult({
          reels: [],
          loading: false,
          error: error.message || 'Unable to load reels.',
        })
      }
    }

    void load()

    return () => controller.abort()
  }, [attempt])

  return { ...result, retry }
}
