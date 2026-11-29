import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { searchEvidence } from '../features/evidence/searchEvidence.js'

// Serialize registration/cleanup for each modelContext.
// This avoids asynchronous registration races under StrictMode.
const registryQueues = new WeakMap()

function enqueue(api, task) {
  const previous = registryQueues.get(api) ?? Promise.resolve()
  const current = previous.then(task)

  // Keep the queue usable even if an operation fails.
  registryQueues.set(api, current.catch(() => {}))

  return current
}

function getModelContext() {
  const current = document.modelContext

  if (typeof current?.registerTool === 'function') {
    return current
  }

  const legacy = navigator.modelContext

  if (typeof legacy?.registerTool === 'function') {
    return legacy
  }

  return null
}

export default function useEvidenceMcp({ clips, loading, error }) {
  const snapshotRef = useRef({ clips, loading, error })
  const [registrationError, setRegistrationError] = useState('')

  // Update after commit, not during render.
  // The tool remains registered while its data snapshot changes.
  useLayoutEffect(() => {
    snapshotRef.current = { clips, loading, error }
  }, [clips, loading, error])

  useEffect(() => {
    const api = getModelContext()

    // Unsupported browser: leave the ordinary UI unchanged.
    if (!api) return

    const controller = new AbortController()
    let ownsRegistration = false

    const tool = {
      name: 'searchEvidenceClips',
      description:
        'Find public evidence records by player in the currently loaded archive.',
      inputSchema: {
        type: 'object',
        properties: {
          player: {
            type: 'string',
            minLength: 1,
            maxLength: 80,
            description: 'Player name or part of a player name.',
          },
        },
        required: ['player'],
        additionalProperties: false,
      },
      annotations: {
        readOnlyHint: true,
        untrustedContentHint: true,
      },
      async execute(input) {
        if (controller.signal.aborted) {
          throw new Error('Evidence search is no longer available on this page.')
        }

        const snapshot = snapshotRef.current

        if (snapshot.loading) {
          throw new Error('Evidence is still loading. Try again shortly.')
        }

        if (snapshot.error) {
          throw new Error('Evidence is unavailable. Reload the archive first.')
        }

        return searchEvidence(snapshot.clips, input)
      },
    }

    void enqueue(api, async () => {
      if (controller.signal.aborted) return

      await api.registerTool(tool, {
        signal: controller.signal,
      })

      ownsRegistration = true
    }).catch(() => {
      if (!controller.signal.aborted) {
        setRegistrationError('Unable to register evidence search.')
      }
    })

    return () => {
      // Current API: abort unregisters this registration.
      controller.abort()

      // Legacy API: serialize cleanup before another registration.
      void enqueue(api, async () => {
        if (!ownsRegistration) return

        if (typeof api.unregisterTool === 'function') {
          await api.unregisterTool(tool.name)
        }

        ownsRegistration = false
      }).catch(() => {
        // Cleanup must not cause an unhandled rejection.
        // Current implementations are already cleaned through AbortSignal.
      })
    }
  }, [])

  return registrationError
}
