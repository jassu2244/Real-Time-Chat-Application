import React, { createContext, useContext, useEffect, useState } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api.get('/api/auth/getcurrentuser', { signal: controller.signal })
      .then(({ data }) => setUser(data))
      .catch(err => {
        if (controller.signal.aborted || err.response?.status === 401) return
        setError(err.response ? 'Session check failed. Try signing in.' : 'Cannot reach the chat server.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [retry])

  async function login(username, password) {
    try {
      const response = await api.post('/api/auth/login', { username, password })
      setUser(response.data)
      setError('')
      return { ok: true }
    } catch (err) {
      return { error: err.response?.data?.message || 'Unable to sign in. Try again.' }
    }
  }

  async function register(username, email, password) {
    try {
      await api.post('/api/auth/register-user', { username, email, password })
    } catch (err) {
      return { error: err.response?.data?.message || 'Registration failed. Try again.' }
    }
    const result = await login(username, password)
    return result.ok ? result : { error: 'Account created. Sign in to continue.' }
  }

  async function logout() {
    try {
      await api.post('/api/auth/logout')
      setError('')
      setUser(null)
    } catch {
      setError('Unable to sign out. Try again.')
    }
  }

  function restore() {
    setError('')
    setLoading(true)
    setRetry(retry + 1)
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, login, register, logout, restore }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
