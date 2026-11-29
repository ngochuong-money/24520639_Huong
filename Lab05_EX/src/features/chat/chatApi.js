import { isMessage } from './chatState.js'
import { validateMessage } from './validateMessage.js'

async function requestMessages(roomId, user, signal, text) {
  const token = await user.getIdToken()

  if (signal.aborted) {
    throw new DOMException('Request aborted', 'AbortError')
  }

  const sending = text !== undefined

  const response = await fetch(
    `/api/v2/rooms/${encodeURIComponent(roomId)}/messages`,
    {
      method: sending ? 'POST' : 'GET',
      signal,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(sending ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(sending ? { body: JSON.stringify({ text }) } : {}),
    },
  )

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.error?.message || `Chat request failed (${response.status}).`)
  }

  if (sending) {
    if (!isMessage(result.data, roomId)) {
      throw new Error('Invalid message response.')
    }
  } else if (
    !Array.isArray(result.data) ||
    !result.data.every((message) => isMessage(message, roomId))
  ) {
    throw new Error('Invalid history response.')
  }

  return result.data
}

export function getMessages(roomId, user, signal) {
  return requestMessages(roomId, user, signal)
}

export function postMessage(roomId, user, signal, text) {
  const validatedText = validateMessage(roomId, text)
  return requestMessages(roomId, user, signal, validatedText)
}
