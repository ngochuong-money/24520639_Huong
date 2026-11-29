import { useCallback, useEffect, useReducer } from 'react'
import Pusher from 'pusher-js'
import { getMessages } from '../features/chat/chatApi.js'
import {
  chatReducer,
  initialChatState,
  isMessage,
} from '../features/chat/chatState.js'

export default function useRealtimeRoom(roomId, user) {
  const [state, dispatch] = useReducer(chatReducer, initialChatState)

  const acceptMessage = useCallback(
    (message) => {
      if (isMessage(message, roomId)) {
        dispatch({ type: 'message', message })
      }
    },
    [roomId],
  )

  useEffect(() => {
    dispatch({ type: 'reset' })
    const key = import.meta.env.VITE_PUSHER_KEY
    const cluster = import.meta.env.VITE_PUSHER_CLUSTER

    if (!key || !cluster) {
      dispatch({
        type: 'error',
        message: 'Configure Pusher key and cluster in .env.local.',
      })
      dispatch({ type: 'connection', value: 'unavailable' })
      return
    }

    let client
    let channel
    let historyController
    const lifetime = new AbortController()

    const channelName = `room-${roomId}`

    async function loadHistory() {
      if (lifetime.signal.aborted) return
      historyController?.abort()
      const controller = new AbortController()
      historyController = controller

      try {
        const messages = await getMessages(roomId, user, controller.signal)

        if (!controller.signal.aborted) {
          dispatch({ type: 'history', messages })
        }
      } catch (error) {
        if (controller.signal.aborted || error.name === 'AbortError') return

        dispatch({
          type: 'error',
          message: error.message || 'Unable to load message history.',
        })
      }
    }

    function handleConnection({ current }) {
      if (lifetime.signal.aborted) return
      dispatch({ type: 'connection', value: current })
    }

    function handleConnectionError() {
      if (lifetime.signal.aborted) return
      dispatch({
        type: 'error',
        message: 'Connection interrupted. Waiting for reconnection.',
      })
    }

    function handleSubscriptionError() {
      if (lifetime.signal.aborted) return
      dispatch({
        type: 'error',
        message: 'Unable to subscribe to this room.',
      })
    }

    function handleSubscribed() {
      if (lifetime.signal.aborted) return
      // Listener is already bound before history is requested.
      // Re-subscription also refreshes messages missed during disconnection.
      dispatch({ type: 'connection', value: 'connected' })
      void loadHistory()
    }

    function handleMessage(message) {
      if (!lifetime.signal.aborted) acceptMessage(message)
    }

    function cleanup() {
      lifetime.abort()
      historyController?.abort()

      if (channel) {
        channel.unbind('chat-message', handleMessage)
        channel.unbind('pusher:subscription_succeeded', handleSubscribed)
        channel.unbind('pusher:subscription_error', handleSubscriptionError)
      }

      if (client) {
        client.connection.unbind('state_change', handleConnection)
        client.connection.unbind('error', handleConnectionError)
        client.unsubscribe(channelName)
        client.disconnect()
      }
    }

    try {
      client = new Pusher(key, {
        cluster,
        forceTLS: true,
      })

      client.connection.bind('state_change', handleConnection)
      client.connection.bind('error', handleConnectionError)

      channel = client.subscribe(channelName)
      channel.bind('chat-message', handleMessage)
      channel.bind('pusher:subscription_succeeded', handleSubscribed)
      channel.bind('pusher:subscription_error', handleSubscriptionError)
    } catch {
      cleanup()
      dispatch({
        type: 'error',
        message: 'Unable to initialize the real-time connection.',
      })
      dispatch({ type: 'connection', value: 'failed' })
      return
    }

    return cleanup
  }, [roomId, user, acceptMessage])

  return { ...state, acceptMessage }
}
