import React, { useEffect, useState } from 'react'
import api from '../api/axios'

export default function OnlineUsers({ current, selected, select, online, threads, revision }) {
  const [names, setNames] = useState([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('loading')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setStatus('loading')
    api.get('/api/users/all', { signal: controller.signal }).then(({ data }) => {
      setNames(data.map(person => person.username))
      setStatus('ready')
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('failed')
    })
    return () => controller.abort()
  }, [revision, retry])

  const contacts = [...new Set([...names, ...(online ?? []), ...threads.keys()])]
    .filter(name => name && name !== current && name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => a.localeCompare(b))

  return (
    <nav aria-label="Direct messages">
      <label>Direct messages
        <input type="search" placeholder="Find a contact" value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      {status === 'loading' && <p role="status">Loading contacts…</p>}
      {status === 'failed' && <button onClick={() => setRetry(retry + 1)}>Retry loading contacts</button>}
      {status === 'ready' && !contacts.length && <p>{query ? 'No matches' : 'No other contacts yet'}</p>}
      {contacts.map(name => (
        <button key={name} className="contact" aria-pressed={selected === name} onClick={() => select(name)}>
          <span className="avatar">{name.slice(0, 2).toUpperCase()}</span>
          <span>{name}<small>{!online ? 'Unknown' : online.includes(name) ? 'Online' : 'Offline'}</small></span>
          {!!threads.get(name)?.unread && <b>{threads.get(name).unread} unread</b>}
        </button>
      ))}
    </nav>
  )
}
