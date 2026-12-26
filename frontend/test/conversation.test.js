import test from 'node:test'
import assert from 'node:assert/strict'
import { conversations, peerFor } from '../src/conversation.js'

const dm = { id: 7, sender: 'Sam', receiver: 'Lee', messageType: 'PRIVATE_MESSAGE' }

test('incoming, outgoing and public traffic have distinct keys', () => {
  assert.equal(peerFor(dm, 'Lee'), 'Sam')
  assert.equal(peerFor(dm, 'Sam'), 'Lee')
  assert.equal(peerFor(dm, 'Jo'), undefined)
  assert.equal(peerFor({ ...dm, sender: 'PUBLIC' }, 'Lee'), 'PUBLIC')
  assert.equal(peerFor({ messageType: 'CHAT' }, 'Lee'), null)
})

test('late history merges with live updates and keeps the cursor exclusive', () => {
  let state = conversations(new Map(), { type: 'live', peer: 'Sam', row: { id: 52 } })
  const rows = Array.from({ length: 51 }, (_, i) => ({ id: 51 - i }))
  state = conversations(state, { type: 'history', peer: 'Sam', rows })
  assert.equal(state.get('Sam').before, 2)
  state = conversations(state, { type: 'history', peer: 'Sam', rows: [{ id: 1 }] })
  assert.equal(state.get('Sam').rows.length, 52)
  assert.equal(state.get('Sam').rows.at(-1).id, 52)
  assert.equal(state.get('Sam').before, null)
})

test('duplicate delivery counts once and opening a different thread preserves unread', () => {
  const action = { type: 'live', peer: 'Sam', row: dm, unread: true }
  let state = conversations(conversations(new Map(), action), action)
  state = conversations(state, { type: 'read', peer: 'Jo' })
  assert.equal(state.get('Sam').unread, 1)
  assert.deepEqual(state.get('Jo').rows, [])
  state = conversations(state, { type: 'read', peer: 'Sam' })
  assert.equal(state.get('Sam').unread, 0)
})

test('only a matching echo clears the submitted draft', () => {
  let state = conversations(new Map(), { type: 'draft', peer: 'Lee', text: 'new' })
  const action = { type: 'live', peer: 'Lee', row: dm, sent: 'old', confirmed: true }
  state = conversations(state, action)
  assert.equal(state.get('Lee').draft, 'new')
  state = conversations(state, { ...action, confirmed: false, sent: 'new' })
  assert.equal(state.get('Lee').draft, 'new')
  state = conversations(state, { ...action, sent: 'new' })
  assert.equal(state.get('Lee').draft, '')
})
