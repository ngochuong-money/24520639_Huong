export const ROOMS = [
  { id: 'nasa', label: 'NASA' },
  { id: 'esports-tribunal', label: 'Esports Tribunal' },
  { id: 'notNasa', label: 'Not NASA' },
]

export const initialChatState = {
  messages: [],
  loading: true,
  error: '',
  connection: 'connecting',
}

export function isMessage(value, roomId) {
  return (
    value !== null &&
    typeof value === 'object' &&
    ROOMS.some((room) => room.id === roomId) &&
    ['_id', 'roomId', 'text', 'senderUid', 'senderName', 'role'].every(
      (field) => typeof value[field] === 'string' && value[field].trim(),
    ) &&
    value.roomId === roomId &&
    value.text.length <= 2000 &&
    typeof value.createdAt === 'string' &&
    Number.isFinite(Date.parse(value.createdAt))
  )
}

function mergeMessages(existing, incoming) {
  const byId = new Map(existing.map((message) => [message._id, message]))

  for (const message of incoming) {
    byId.set(message._id, message)
  }

  return [...byId.values()].sort(
    (a, b) =>
      Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
      a._id.localeCompare(b._id),
  )
}

export function chatReducer(state, action) {
  switch (action.type) {
    case 'reset':
      return { ...initialChatState, messages: [] }

    case 'connection':
      return { ...state, connection: action.value }

    case 'history':
      return {
        ...state,
        loading: false,
        error: '',
        messages: mergeMessages(state.messages, action.messages),
      }

    case 'message':
      return {
        ...state,
        messages: mergeMessages(state.messages, [action.message]),
      }

    case 'error':
      return { ...state, loading: false, error: action.message }

    default:
      return state
  }
}
