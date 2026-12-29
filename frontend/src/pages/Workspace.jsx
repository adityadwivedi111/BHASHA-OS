import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Briefcase, FileText, History, ListChecks, MessageCircle, RefreshCw } from 'lucide-react'
import EmptyState from '../components/EmptyState'
import Preferences from '../components/Preferences'
import { useApp } from '../context/AppContext'
import { api } from '../lib/api'
import { MODES } from '../lib/i18n'

const CAPABILITY_LABELS = {
  speech_to_text: 'Speech to text', text_to_speech: 'Text to speech', language_model: 'Language model',
  translation: 'Translation', document_extraction: 'Document reading',
}

function SystemStatus() {
  const [state, setState] = useState({ phase: 'loading' })
  const check = useCallback(() => {
    setState({ phase: 'loading' })
    api('/health').then((data) => setState({ phase: 'ok', data })).catch(() => setState({ phase: 'error' }))
  }, [])
  useEffect(check, [check])

  return (
    <section className="panel" aria-live="polite">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">System status</h2>
        <button className="btn" onClick={check} disabled={state.phase === 'loading'}><RefreshCw size={16} />Check again</button>
      </div>
      {state.phase === 'loading' && <p className="mt-3 text-sm text-muted">Checking the server…</p>}
      {state.phase === 'error' && <p className="mt-3 text-sm text-warn">The server is unreachable.</p>}
      {state.phase === 'ok' && (
        <ul className="mt-3 space-y-2 text-sm">
          <li className="flex justify-between"><span>Server</span><span className="text-cyan">Connected</span></li>
          {Object.entries(state.data.capabilities).map(([key, c]) => (
            <li key={key} className="flex justify-between"><span>{CAPABILITY_LABELS[key] ?? key}</span><span className="text-muted">{c.configured ? 'Configured' : 'Not configured'}</span></li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Title({ children }) {
  return <h1 className="mb-5 text-2xl font-bold">{children}</h1>
}

export function Dashboard() {
  const { t, user, prefs } = useApp()
  const name = user?.displayName || user?.email?.split('@')[0] || t('guest')
  const mode = MODES.find((m) => m.id === prefs.mode) ?? MODES[1]
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">{t('hello')}, {name}</h1>
        <p className="mt-1 text-sm text-muted">{t('welcome')} · {prefs.language === 'hi' ? mode.hi : mode.en}</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-3">
        {[['/app/assistant', 'assistant', MessageCircle], ['/app/documents', 'documents', FileText], ['/app/tasks', 'tasks', ListChecks]].map(([to, key, Icon]) => (
          <Link key={to} to={to} className="btn !justify-start py-3"><Icon size={18} className="text-cyan" />{t(key)}</Link>
        ))}
      </div>
      <SystemStatus />
    </div>
  )
}

export function Assistant() {
  const { t } = useApp()
  return <><Title>{t('assistant')}</Title><EmptyState icon={MessageCircle} title="No conversations yet" phase="3">Voice and text conversations, and actions you confirm before they run, will appear here.</EmptyState></>
}

export function Documents() {
  const { t } = useApp()
  return <><Title>{t('documents')}</Title><EmptyState icon={FileText} title="No documents yet" phase="4">Upload a PDF or photo to get an explanation, key dates and amounts. Nothing can be uploaded yet.</EmptyState></>
}

export function Tasks() {
  const { t } = useApp()
  return <><Title>{t('tasks')}</Title><EmptyState icon={ListChecks} title="No tasks or reminders" phase="4">Tasks, reminders and notes you approve will be listed here.</EmptyState></>
}

export function Business() {
  const { t } = useApp()
  return <><Title>{t('business')}</Title><EmptyState icon={Briefcase} title="No records yet" phase="4">Sales, expenses and daily totals will come only from records you add.</EmptyState></>
}

export function HistoryPage() {
  const { t } = useApp()
  return <><Title>{t('history')}</Title><EmptyState icon={History} title="Nothing to show" phase="4">Past conversations and completed actions will appear here.</EmptyState></>
}

export function SettingsPage() {
  const { t, prefs, setPrefs, user, demo, leave } = useApp()
  const navigate = useNavigate()
  return (
    <div className="space-y-4">
      <Title>{t('settings')}</Title>
      <section className="panel space-y-6">
        <Preferences />
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" className="size-5" checked={prefs.theme === 'light'} onChange={(e) => setPrefs({ theme: e.target.checked ? 'light' : 'dark' })} />
          Light theme
        </label>
      </section>
      <section className="panel">
        <h2 className="font-semibold">Account</h2>
        <p className="my-2 text-sm text-muted">{demo ? 'Demo mode: you are not signed in.' : user?.email}</p>
        <button className="btn" onClick={async () => { await leave(); navigate('/') }}>{demo ? 'Exit demo' : 'Sign out'}</button>
      </section>
      <p className="text-xs text-muted">Voice, memory and privacy controls arrive with the features they control (Phases 3 and 4).</p>
    </div>
  )
}
