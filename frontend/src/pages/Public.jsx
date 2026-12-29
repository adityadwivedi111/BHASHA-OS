import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Mic } from 'lucide-react'
import Preferences from '../components/Preferences'
import { useApp } from '../context/AppContext'
import { firebaseConfigured } from '../lib/firebase'

export function Landing() {
  const { t } = useApp()
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col items-center justify-center px-5 text-center">
      <motion.div aria-hidden="true" animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 4, repeat: Infinity }} className="grid size-28 place-items-center rounded-full border border-cyan/40 bg-surface shadow-[0_0_60px] shadow-cyan/20">
        <Mic size={36} className="text-cyan" />
      </motion.div>
      <h1 className="mt-8 text-4xl font-bold tracking-tight sm:text-5xl">BHASHA OS</h1>
      <p className="mt-3 text-lg">{t('welcome')}</p>
      <p className="mt-3 max-w-xl text-sm text-muted">A voice-first layer that is being built to turn everyday Hindi, English and Hinglish instructions into actions you approve.</p>
      <Link to="/onboarding" className="btn btn-primary mt-8">Get started <ArrowRight size={16} /></Link>
    </main>
  )
}

export function Onboarding() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <h1 className="text-2xl font-bold">Set your preferences</h1>
      <p className="mb-6 mt-1 text-sm text-muted">You can change these any time in Settings.</p>
      <div className="panel"><Preferences /></div>
      <Link to="/login" className="btn btn-primary mt-6">Continue <ArrowRight size={16} /></Link>
    </main>
  )
}

export function Login() {
  const { signedIn, authReady, signIn, register, startDemo } = useApp()
  const [form, setForm] = useState({ email: '', password: '' })
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  if (authReady && signedIn) return <Navigate to="/app" replace />

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await (creating ? register : signIn)(form.email, form.password)
    } catch (err) {
      setError(err.code === 'auth/network-request-failed' ? 'No connection. Check your internet and try again.' : 'Could not sign you in. Check your email and password (at least 6 characters).')
    } finally {
      setBusy(false)
    }
  }

  const field = (key, type, label) => (
    <label className="block text-sm">{label}
      <input className="field mt-1" type={type} required minLength={key === 'password' ? 6 : undefined} autoComplete={key === 'email' ? 'email' : creating ? 'new-password' : 'current-password'} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </label>
  )

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 px-5">
      <h1 className="text-2xl font-bold">{creating ? 'Create account' : 'Sign in'}</h1>
      {firebaseConfigured ? (
        <form onSubmit={submit} className="panel space-y-3">
          {field('email', 'email', 'Email')}
          {field('password', 'password', 'Password')}
          {error && <p role="alert" className="text-sm text-warn">{error}</p>}
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'}</button>
          <button type="button" className="min-h-11 w-full text-sm text-muted underline" onClick={() => setCreating(!creating)}>{creating ? 'I already have an account' : 'Create a new account'}</button>
        </form>
      ) : (
        <p className="panel text-sm text-muted">Firebase is not configured, so accounts are unavailable. You can explore in demo mode.</p>
      )}
      <button className="btn" onClick={() => { startDemo(); navigate('/app') }}>Continue in demo mode</button>
    </main>
  )
}
