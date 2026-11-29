import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createSupportTool } from '../features/chat/createSupportTool.js'

const queues = new WeakMap()

function enqueue(api, task) {
  const previous = queues.get(api) ?? Promise.resolve()
  const current = previous.then(task)
  queues.set(api, current.catch(() => {}))
  return current
}

export default function useSupportMessageMcp({ user, roomId, onMessage }) {
  const sessionRef = useRef({ user, roomId, onMessage })
  const pendingRef = useRef(null)
  const sequenceRef = useRef(0)

  const [request, setRequest] = useState(null)
  const [registrationError, setRegistrationError] = useState('')

  useLayoutEffect(() => {
    sessionRef.current = { user, roomId, onMessage }
  }, [user, roomId, onMessage])

  const requestConsent = useCallback(({ roomId, message, signal }) => {
    if (signal.aborted) return Promise.resolve(false)

    if (pendingRef.current) {
      return Promise.reject(new Error('Another approval is already open.'))
    }

    return new Promise((resolve) => {
      const id = ++sequenceRef.current

      function finish(approved, updateUi = true) {
        if (pendingRef.current?.id !== id) return

        signal.removeEventListener('abort', handleAbort)
        pendingRef.current = null

        if (updateUi) setRequest(null)
        resolve(approved)
      }

      function handleAbort() {
        finish(false)
      }

      pendingRef.current = { id, finish }
      signal.addEventListener('abort', handleAbort, { once: true })
      setRequest({ id, roomId, message })
    })
  }, [])

  const decide = useCallback((approved) => {
    pendingRef.current?.finish(approved)
  }, [])

  useEffect(() => {
    const api =
      typeof document.modelContext?.registerTool === 'function'
        ? document.modelContext
        : navigator.modelContext

    if (typeof api?.registerTool !== 'function') return

    const controller = new AbortController()
    let ownsRegistration = false

    const tool = createSupportTool({
      getSession: () => sessionRef.current,
      requestConsent,
      signal: controller.signal,
    })

    void enqueue(api, async () => {
      if (controller.signal.aborted) return

      await api.registerTool(tool, { signal: controller.signal })
      ownsRegistration = true
    }).catch(() => {
      if (!controller.signal.aborted) {
        setRegistrationError('Assistant messaging is unavailable.')
      }
    })

    return () => {
      // Resolve consent without updating an unmounting component.
      pendingRef.current?.finish(false, false)
      controller.abort()

      void enqueue(api, async () => {
        if (!ownsRegistration) return

        if (typeof api.unregisterTool === 'function') {
          await api.unregisterTool(tool.name)
        }

        ownsRegistration = false
      }).catch(() => {})
    }
  }, [requestConsent])

  return { request, decide, registrationError }
}
