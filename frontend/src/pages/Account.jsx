import React, { useState } from 'react'
import { Activity } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Account({ creating = false }) {
  const { login, register, error: sessionError, restore } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  async function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const name = fields.get('username').trim()
    const password = fields.get('password')
    setBusy(true)
    setError('')
    const result = creating
      ? await register(name, fields.get('email').trim(), password)
      : await login(name, password)
    if (result.ok) navigate('/', { replace: true })
    else setError(result.error)
    setBusy(false)
  }

  return (
    <main className="auth-wrapper">
      <form className="auth" onSubmit={submit}>
        <header><Activity /> Pulse</header>
        <h1>{creating ? 'Create an account' : 'Welcome back'}</h1>
        {sessionError && (
          <div role="alert">
            {sessionError} <button type="button" disabled={busy} onClick={restore}>Retry</button>
          </div>
        )}
        <label>Username<input name="username" required autoComplete="username"
          maxLength={creating ? 48 : undefined} /></label>
        {creating && <label>Email<input type="email" name="email" required autoComplete="email" /></label>}
        <label>Password<input name="password" type="password" required minLength={creating ? 8 : undefined}
          placeholder={creating ? 'At least 8 characters' : ''}
          autoComplete={creating ? 'new-password' : 'current-password'} /></label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'}</button>
        <Link to={creating ? '/login' : '/register'}>{creating ? 'Sign in instead' : 'Create an account'}</Link>
      </form>
    </main>
  )
}
