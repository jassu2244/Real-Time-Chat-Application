export const MESSAGE_LIMIT = 255

export function insertEmoji(text, start, end, emoji) {
  const value = text.slice(0, start) + emoji + text.slice(end)
  if (value.length > MESSAGE_LIMIT) return null
  return { value, cursor: start + emoji.length }
}
