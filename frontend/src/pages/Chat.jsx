import React, { useEffect, useReducer, useRef, useState } from 'react'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { Activity, ArrowLeft, Hash, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import api, { API_URL } from '../api/axios'
import { conversations, peerFor } from '../conversation'
import OnlineUsers from '../components/OnlineUsers'
import MessageList from '../components/MessageList'
import MessageInput from '../components/MessageInput'

export default function Chat() {
  const { user: { username }, logout, error } = useAuth()
  const [threads, dispatch] = useReducer(conversations, new Map())
  const [peer, setPeer] = useState(null)
  const selected = useRef(null)
  const [directory, setDirectory] = useState(false)
  const [connected, setConnected] = useState(false)
  const [revision, refresh] = useReducer(n => n + 1, 0)
  const [online, setOnline] = useState([])
  const [history, setHistory] = useState('loading')
  const [sendError, setSendError] = useState('')
  const [sending, setSending] = useState(false)
  const client = useRef(null)
  const pending = useRef(null)
  const request = useRef(null)
  const thread = threads.get(peer)
  const title = peer ?? 'Public Lounge'

  function finish(message = '') {
    clearTimeout(pending.current?.timer)
    pending.current = null
    setSending(false)
    setSendError(message)
  }

  useEffect(() => {
    let active = true
    const socket = new Client({
      webSocketFactory: () => new SockJS(API_URL + '/ws'),
      reconnectDelay: 4000,
    })
    client.current = socket
    function receive(frame) {
      if (!active) return
      const row = JSON.parse(frame.body)
      if (['JOIN', 'LEAVE'].includes(row.messageType)) {
        setOnline(names => {
          const others = (names ?? []).filter(name => name !== row.sender)
          return row.messageType === 'JOIN' ? [...others, row.sender] : others
        })
        return
      }
      const target = peerFor(row, username)
      if (target === undefined) return
      const sent = pending.current
      const confirmed = row.sender === username && sent?.id === row.clientId && !!sent
      dispatch({ type: 'live', peer: target, row, confirmed, sent: sent?.text,
        unread: row.sender !== username && selected.current !== target })
      if (confirmed) finish()
    }
    socket.onConnect = () => {
      if (!active) return
      socket.subscribe('/topic/public', receive)
      socket.subscribe('/user/queue/private', receive)
      socket.subscribe('/user/queue/errors', frame => {
        if (active) finish(JSON.parse(frame.body).message)
      })
      setConnected(true)
      refresh()
    }
    socket.onWebSocketClose = () => {
      if (!active) return
      setConnected(false)
      if (pending.current) finish('Delivery uncertain. Check history before retrying.')
    }
    socket.activate()
    return () => {
      active = false
      clearTimeout(pending.current?.timer)
      socket.deactivate()
    }
  }, [username])

  useEffect(() => {
    if (!connected) return
    const controller = new AbortController()
    const sync = async () => {
      try {
        const { data } = await api.get('/api/users/online', { signal: controller.signal })
        setOnline(data.map(person => person.username))
      } catch {
        if (!controller.signal.aborted) setOnline(null)
      }
    }
    sync()
    const timer = setInterval(sync, 30000)
    return () => {
      clearInterval(timer)
      controller.abort()
    }
  }, [connected, revision])

  async function load(before) {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setHistory(before ? 'older' : 'loading')
    try {
      const { data } = await api.get('/api/messages/' + (peer === null ? 'public' : 'private'), {
        params: { limit: 51, before, user2: peer }, signal: controller.signal,
      })
      if (controller.signal.aborted) return
      dispatch({ type: 'history', peer, rows: data })
      setHistory('ready')
    } catch {
      if (!controller.signal.aborted) setHistory(before ? 'olderFailed' : 'failed')
    }
  }

  useEffect(() => {
    load()
    return () => request.current?.abort()
  }, [peer, revision])

  function select(name) {
    if (name !== peer) setHistory('loading')
    selected.current = name
    setPeer(name)
    setDirectory(false)
    dispatch({ type: 'read', peer: name })
  }

  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 720px)')
    function showRoom() {
      if (!mobile.matches && directory) select(peer)
    }
    showRoom()
    mobile.addEventListener('change', showRoom)
    return () => mobile.removeEventListener('change', showRoom)
  }, [directory, peer])

  function send() {
    const text = thread?.draft
    if (!client.current.connected || pending.current || !text?.trim()) return
    try {
      const id = crypto.randomUUID()
      pending.current = { id, text, timer: setTimeout(() => {
        finish('No confirmation. Check history before retrying.')
        refresh()
      }, 12000) }
      setSending(true)
      setSendError('')
      client.current.publish({
        destination: peer === null ? '/app/chat.sendMessage' : '/app/chat.sendPrivateMessage',
        body: JSON.stringify({ content: text, receiver: peer, clientId: id }),
      })
    } catch {
      finish('Unable to send. Your draft is saved in this tab.')
    }
  }

  return (
    <main className={directory ? 'desk browsing' : 'desk'}>
      <aside>
        <header><Activity aria-hidden="true" /> Pulse</header>
        <button className="contact" aria-pressed={peer === null} onClick={() => select(null)}>
          <Hash /> Public Lounge {threads.get(null)?.unread || ''}
        </button>
        <OnlineUsers current={username} selected={peer} select={select} online={connected ? online : null}
          threads={threads} revision={revision} />
        <footer><strong>{username}</strong><button onClick={logout} aria-label="Sign out"><LogOut /></button></footer>
        {error && <p role="alert">{error}</p>}
      </aside>
      <section className="room" key={JSON.stringify(peer)}>
        <header>
          <button className="back" onClick={() => { selected.current = undefined; setDirectory(true) }} aria-label="Show conversations"><ArrowLeft /></button>
          <div><h1 title={title}>{title}</h1>
            <small role="status">{!connected ? 'Reconnecting…' : !online ? 'Presence unavailable'
              : peer === null ? online.length + ' online' : online.includes(peer) ? 'Online' : 'Offline'}</small>
          </div>
        </header>
        <MessageList rows={thread?.rows ?? []} current={username}
          before={thread?.before} load={load} status={history} />
        {sendError && <p role="alert">{sendError}</p>}
        <MessageInput text={thread?.draft ?? ''} title={title} send={send} sending={sending}
          connected={connected} change={text => dispatch({ type: 'draft', peer, text })} />
      </section>
    </main>
  )
}
