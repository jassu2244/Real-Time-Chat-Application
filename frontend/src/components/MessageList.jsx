import React, { useLayoutEffect, useRef, useState } from 'react'
import dayjs from 'dayjs'

export default function MessageList({ rows, current, status, before, load }) {
  const [query, setQuery] = useState('')
  const log = useRef(null)
  const [away, setAway] = useState(false)
  const previousQuery = useRef('')
  const pinned = useRef(true)
  const previousHeight = useRef(null)
  const visible = rows.filter(row => row.content?.toLowerCase().includes(query.trim().toLowerCase()))

  useLayoutEffect(() => {
    const el = log.current
    const filtering = previousQuery.current !== query
    previousQuery.current = query
    if (filtering) {
      el.scrollTop = query ? 0 : el.scrollHeight
      pinned.current = !query
      setAway(false)
    } else if (previousHeight.current !== null && status === 'ready') {
      el.scrollTop += el.scrollHeight - previousHeight.current
      previousHeight.current = null
    } else if (pinned.current && !query) {
      el.scrollTop = el.scrollHeight
    }
  }, [rows, status, query])

  useLayoutEffect(() => {
    const el = log.current
    const observer = new ResizeObserver(() => {
      if (pinned.current && !previousQuery.current) el.scrollTop = el.scrollHeight
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  function older() {
    previousHeight.current = log.current.scrollHeight
    load(before)
  }

  return (
    <>
      <input type="search" aria-label="Search loaded messages" placeholder="Search loaded messages"
        value={query} onChange={event => setQuery(event.target.value)} />
      <div className="log" ref={log} onScroll={({ currentTarget: el }) => {
        if (!el.clientHeight) return
        pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60
        setAway(!pinned.current)
      }}>
        {status === 'failed' && <button onClick={() => load()}>Retry loading messages</button>}
        {status === 'olderFailed' && <button onClick={older}>Retry older messages</button>}
        {status === 'ready' && before && <button onClick={older}>Load older messages</button>}
        {['loading', 'older'].includes(status) && <p role="status">Loading messages…</p>}
        {status === 'ready' && !visible.length && <p>{query ? 'No matching messages' : 'Send the first message.'}</p>}
        <div role="log" aria-label="Messages">
          {visible.map((row, index) => {
            const time = dayjs(row.timeStamp)
            const mine = row.sender === current
            return (
              <React.Fragment key={row.id}>
                {(!index || !time.isSame(visible[index - 1].timeStamp, 'day')) &&
                  <div className="day">{time.format('ddd, D MMM YYYY')}</div>}
                <article className={mine ? 'mine' : ''}>
                  <small>{mine ? 'You' : row.sender} · <time dateTime={row.timeStamp}>{time.format('HH:mm')}</time></small>
                  <div>{row.content}</div>
                </article>
              </React.Fragment>
            )
          })}
        </div>
      </div>
      {away && !query && (
        <button className="latest" onClick={() => { log.current.scrollTop = log.current.scrollHeight }}>
          Jump to latest
        </button>
      )}
    </>
  )
}
