import test from 'node:test'
import assert from 'node:assert/strict'
import { insertEmoji, MESSAGE_LIMIT } from '../src/emoji.js'

test('inserts a complete emoji at the caret and preserves surrounding text', () => {
  const emoji = '👩🏽‍💻'
  assert.deepEqual(insertEmoji('Hi !', 3, 3, emoji), {
    value: 'Hi ' + emoji + '!', cursor: 3 + emoji.length,
  })
})

test('replaces selected text and continues at the new cursor', () => {
  const first = insertEmoji('Hi there!', 3, 8, '👋')
  const next = insertEmoji(first.value, first.cursor, first.cursor, '😊')
  assert.equal(next.value, 'Hi 👋😊!')
})

test('respects the server length limit without splitting compound emojis', () => {
  const emoji = '👨‍👩‍👧‍👦'
  const full = 'a'.repeat(MESSAGE_LIMIT)
  assert.equal(insertEmoji(full, 0, emoji.length - 1, emoji), null)
  assert.equal(insertEmoji(full, 0, emoji.length, emoji).value.length, MESSAGE_LIMIT)
})
