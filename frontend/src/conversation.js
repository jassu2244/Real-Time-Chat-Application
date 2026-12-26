export function peerFor(message, username) {
  if (message.messageType === 'CHAT') return null
  if (message.messageType !== 'PRIVATE_MESSAGE') return undefined
  if (message.sender === username) return message.receiver
  if (message.receiver === username) return message.sender
}

export function mergeMessages(existing, incoming) {
  const rows = new Map(existing.map(row => [row.id, row]))
  for (const row of incoming) rows.set(row.id, row)
  return [...rows.values()].sort((a, b) => a.id - b.id)
}

export function conversations(state, action) {
  const { peer } = action
  const thread = state.get(peer) ?? { rows: [], draft: '', unread: 0 }
  let next
  switch (action.type) {
    case 'draft':
      next = { ...thread, draft: action.text }
      break
    case 'read':
      next = { ...thread, unread: 0 }
      break
    case 'history': {
      const rows = action.rows.slice(0, 50)
      next = {
        ...thread,
        rows: mergeMessages(thread.rows, rows),
        before: action.rows.length > 50 ? rows.at(-1).id : null,
      }
      break
    }
    case 'live': {
      const duplicate = thread.rows.some(row => row.id === action.row.id)
      next = {
        ...thread,
        rows: mergeMessages(thread.rows, [action.row]),
        unread: thread.unread + (action.unread && !duplicate ? 1 : 0),
        draft: action.confirmed && thread.draft === action.sent ? '' : thread.draft,
      }
      break
    }
    default:
      return state
  }
  return new Map(state).set(peer, next)
}
