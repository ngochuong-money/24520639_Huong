import { useCallback, useEffect, useState } from 'react'

function validateEvidence(data) {
  if (!Array.isArray(data)) {
    throw new Error('Invalid evidence response.')
  }

  const ids = new Set()

  for (const clip of data) {
    if (
      clip === null ||
      typeof clip !== 'object' ||
      typeof clip._id !== 'string' ||
      !clip._id.trim() ||
      ids.has(clip._id) ||
      !['title', 'player', 'type', 'description'].every(
        (field) => typeof clip[field] === 'string',
      )
    ) {
      throw new Error('Invalid or duplicate evidence record.')
    }

    ids.add(clip._id)
  }

  return data
}

export default function useEvidence() {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({
    clips: [],
    loading: true,
    error: '',
  })

  const retry = useCallback(() => {
    setResult({ clips: [], loading: true, error: '' })
    setAttempt((previous) => previous + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadEvidence() {
      try {
        const response = await fetch(
          `${import.meta.env.BASE_URL}data/evidence.json`,
          { signal: controller.signal },
        )

        if (!response.ok) {
          throw new Error(`Unable to load evidence (${response.status}).`)
        }

        const clips = validateEvidence(await response.json())

        if (controller.signal.aborted) return

        setResult({ clips, loading: false, error: '' })
      } catch (error) {
        if (controller.signal.aborted || error.name === 'AbortError') return

        setResult({
          clips: [],
          loading: false,
          error: error instanceof Error ? error.message : 'Unable to load evidence.',
        })
      }
    }

    void loadEvidence()

    return () => controller.abort()
  }, [attempt])

  return { ...result, retry }
}
