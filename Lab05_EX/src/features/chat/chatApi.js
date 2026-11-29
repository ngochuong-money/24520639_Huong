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

  let result
  try {
    result = await response.json()
  } catch (error) {
    if (signal.aborted || error?.name === 'AbortError') throw error
    throw new Error(
      response.ok
        ? 'Invalid chat response. Reload the conversation before retrying.'
        : `Chat service is unavailable (HTTP ${response.status}). Check the backend server and reload the conversation.`,
    )
  }

  if (!response.ok) {
    throw new Error(result?.error?.message || `Chat request failed (${response.status}).`)
  }

  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new Error('Invalid chat response. Reload the conversation before retrying.')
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
