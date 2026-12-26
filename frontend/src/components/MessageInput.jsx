import React, { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Send, Smile, X } from 'lucide-react'
import { insertEmoji, MESSAGE_LIMIT } from '../emoji'

const EmojiPicker = lazy(() => import('./EmojiPicker'))

export default function MessageInput({ text, change, send, sending, connected, title }) {
  const input = useRef(null)
  const picker = useRef(null)
  const toggle = useRef(null)
  const cursor = useRef(null)
  const [open, setOpen] = useState(false)
  const [tooLong, setTooLong] = useState(false)

  useEffect(() => {
    if (!open) return
    function dismiss(event) {
      if (picker.current?.contains(event.target) || toggle.current?.contains(event.target)) return
      setOpen(false)
    }
    function escape(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        input.current.focus()
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
      document.removeEventListener('keydown', escape, true)
    }
  }, [open])

  useLayoutEffect(() => {
    if (cursor.current !== null) {
      input.current.setSelectionRange(cursor.current, cursor.current)
      cursor.current = null
    }
    setTooLong(false)
  }, [text, open])

  function selectEmoji(emoji) {
    const { selectionStart, selectionEnd } = input.current
    const next = insertEmoji(text, selectionStart, selectionEnd, emoji)
    if (!next) {
      setTooLong(true)
      return
    }
    if (next.value === text) {
      input.current.setSelectionRange(next.cursor, next.cursor)
      setTooLong(false)
      return
    }
    cursor.current = next.cursor
    change(next.value)
  }

  function submit(event) {
    event.preventDefault()
    if (!connected || sending || !text.trim()) return
    setOpen(false)
    send()
  }

  return (
    <div className="composer-wrap">
      {open && (
        <div className="emoji-panel" id="emoji-panel" role="dialog" aria-label="Choose an emoji" ref={picker}>
          <Suspense fallback={<p role="status">Loading emojis…</p>}>
            <EmojiPicker onSelect={selectEmoji} />
          </Suspense>
        </div>
      )}
      <form className="composer" onSubmit={submit}>
        <button type="button" ref={toggle} aria-label={open ? 'Close emojis' : 'Choose an emoji'}
          aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? 'emoji-panel' : undefined}
          onClick={() => setOpen(!open)}>
          {open ? <X /> : <Smile />}
        </button>
        <textarea ref={input} rows={2} maxLength={MESSAGE_LIMIT} value={text} aria-label={'Message ' + title}
          placeholder={'Message ' + title} onChange={event => change(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event)
          }} />
        <small role="status">{tooLong ? 'Too long' : sending ? 'Sending…' : text.length + '/' + MESSAGE_LIMIT}</small>
        <button className="primary" disabled={!connected || sending || !text.trim()} aria-label="Send message">
          <Send size={19} />
        </button>
      </form>
    </div>
  )
}
