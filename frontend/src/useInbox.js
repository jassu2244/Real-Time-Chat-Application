import { useCallback, useEffect, useRef, useState } from 'react'
import api from './api/axios'

export function useInbox(revision) {
  const [counts, setCounts] = useState(new Map())
  const [failed, setFailed] = useState(false)
  const timer = useRef()
  const request = useRef()

  const sync = useCallback(() => {
    clearTimeout(timer.current)
    request.current?.abort()
    timer.current = setTimeout(async () => {
      const controller = new AbortController()
      request.current = controller
      try {
        const { data } = await api.get('/api/messages/unread', { signal: controller.signal })
        if (controller.signal.aborted) return
        setCounts(new Map(data.map(({ sender, total }) => [sender, total])))
        setFailed(false)
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    }, 80)
  }, [])

  useEffect(() => {
    sync()
    const interval = setInterval(sync, 30000)
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('online', sync)
    return () => {
      clearInterval(interval)
      clearTimeout(timer.current)
      request.current?.abort()
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('online', sync)
    }
  }, [revision, sync])

  return { counts, failed, sync }
}

// Only rendered incoming bubbles that enter the visible transcript can be read.
export function useReadReceipts(log, peer, rows, enabled, acknowledge) {
  useEffect(() => {
    if (!peer || !enabled) return
    const pending = new Set()
    let timer
    let stopped = false
    let sending = false
    function schedule(delay) {
      if (!sending && !timer && pending.size && !document.hidden && !stopped) {
        timer = setTimeout(flush, delay)
      }
    }
    async function flush() {
      timer = null
      if (document.hidden || stopped || !pending.size) return
      sending = true
      const ids = [...pending].slice(0, 100)
      try {
        await api.post('/api/messages/private/read', { sender: peer, ids })
        ids.forEach(id => pending.delete(id))
        acknowledge(peer, ids)
        sending = false
        schedule(80)
      } catch {
        sending = false
        schedule(5000)
      }
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const id = Number(entry.target.dataset.unreadId)
        if (entry.isIntersecting && !document.hidden) pending.add(id)
      }
      schedule(100)
    }, { root: log.current })
    function observe() {
      observer.disconnect()
      if (!document.hidden) {
        log.current.querySelectorAll('[data-unread-id]').forEach(el => observer.observe(el))
      }
    }
    observe()
    document.addEventListener('visibilitychange', observe)
    return () => {
      stopped = true
      clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', observe)
    }
  }, [log, peer, rows, enabled, acknowledge])
}
