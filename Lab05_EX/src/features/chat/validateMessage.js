import { ROOMS } from './chatState.js'

export function validateMessage(roomId, value) {
  if (!ROOMS.some((room) => room.id === roomId)) {
    throw new Error('Unknown discussion room.')
  }

  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.length > 2000
  ) {
    throw new Error('Message must contain between 1 and 2000 characters.')
  }

  return value.trim()
}
