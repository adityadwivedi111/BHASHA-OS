import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, ListChecks, Mic, NotebookPen, RefreshCw } from 'lucide-react'
import { useApp, useTr } from '../context/AppContext'
import { api } from '../lib/api'
import { MODES } from '../lib/i18n'
import { formatDay, formatWhen, idOf, listRecords } from '../lib/records'

const CAPABILITIES = {
  speech_to_text: ['Server speech to text', 'सर्वर आवाज़ पहचान'], text_to_speech: ['Server speech output', 'सर्वर आवाज़ आउटपुट'],
  language_model: ['Language model', 'भाषा मॉडल'], translation: ['Translation', 'अनुवाद'], document_extraction: ['Document reading', 'दस्तावेज़ पढ़ना'],
}

function SystemStatus() {
  const tr = useTr()
  const [state, setState] = useState({ phase: 'loading' })
  const check = useCallback(() => {
    setState({ phase: 'loading' })
    api('/health').then((data) => setState({ phase: 'ok', data })).catch(() => setState({ phase: 'error' }))
  }, [])
  useEffect(check, [check])
  return (
    <details className="panel">
      <summary className="cursor-pointer font-semibold">
        {tr('System status', 'सिस्टम स्थिति')}: <span className="font-normal text-muted">{state.phase === 'loading' ? tr('checking…', 'जाँच जारी…') : state.phase === 'ok' ? tr('server connected', 'सर्वर जुड़ा है') : tr('server unreachable', 'सर्वर नहीं मिला')}</span>
      </summary>
      {state.phase === 'ok' && (
        <ul className="mt-3 space-y-2 text-sm">
          {Object.entries(state.data.capabilities).map(([key, c]) => (
            <li key={key} className="flex justify-between gap-3"><span>{tr(...(CAPABILITIES[key] ?? [key, key]))}</span><span className="text-muted">{c.configured ? tr('Configured', 'सेट है') : tr('Not configured', 'सेट नहीं है')}</span></li>
          ))}
        </ul>
      )}
      <button className="btn mt-3" onClick={check}><RefreshCw size={16} />{tr('Check again', 'फिर जाँचें')}</button>
    </details>
  )
}

function Panel({ title, to, items, empty, kind, render }) {
  const tr = useTr()
  return (
    <section className="panel min-w-0">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        <Link className="text-sm text-muted underline" to={to}>{tr('View all', 'सभी देखें')}</Link>
      </div>
      {items.length === 0 ? <p className="mt-3 text-sm text-muted">{empty}</p> : (
        <ul className="mt-3 space-y-2 text-sm">
          {items.slice(0, 3).map((r) => (
            <li key={idOf(kind, r)}><p className="truncate">{r.title}</p><p className="text-xs text-muted">{render(r)}</p></li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function Dashboard() {
  const { t, user, demo, prefs } = useApp()
  const tr = useTr()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const name = user?.displayName || user?.email?.split('@')[0] || t('guest')
  const mode = MODES.find((m) => m.id === prefs.mode) ?? MODES[1]

  useEffect(() => {
    Promise.all(['reminders', 'tasks', 'notes'].map((kind) => listRecords(demo, kind)))
      .then(([reminders, tasks, notes]) => setData({ reminders, tasks, notes }))
      .catch((e) => setError(e.message))
  }, [demo])

  const upcoming = data?.reminders.filter((r) => new Date(r.scheduledAt) > new Date()) ?? []
  const pending = data?.tasks.filter((x) => x.status !== 'done') ?? []

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">{t('hello')}, {name}</h1>
        <p className="mt-1 text-sm text-muted">{t('welcome')} · {prefs.language === 'hi' ? `${mode.hi} · ${mode.hintHi}` : `${mode.en} · ${mode.hintEn}`}</p>
      </header>
      <Link to="/app/assistant" className="panel flex items-center gap-4 transition hover:border-cyan">
        <span className="grid size-16 shrink-0 place-items-center rounded-full border-2 border-cyan"><Mic className="text-cyan" /></span>
        <span><span className="block font-semibold">{tr('Speak or type a reminder', 'रिमाइंडर बोलें या लिखें')}</span><span className="text-sm text-muted">{tr('You approve it before it is saved.', 'सहेजने से पहले आप मंज़ूरी देते हैं।')}</span></span>
      </Link>
      <div className="grid gap-3 sm:grid-cols-3">
        {[['/app/documents', ['Documents', 'दस्तावेज़'], FileText], ['/app/tasks?tab=tasks', ['Tasks', 'कार्य'], ListChecks], ['/app/tasks?tab=notes', ['Notes', 'नोट्स'], NotebookPen]].map(([to, label, Icon]) => (
          <Link key={to} to={to} className="btn !justify-start py-3"><Icon size={18} className="text-cyan" />{tr(...label)}</Link>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-warn">{error}</p>}
      {!data && !error && <p className="text-sm text-muted">{tr('Loading your records…', 'आपके रिकॉर्ड लोड हो रहे हैं…')}</p>}
      {data && (
        <div className="grid gap-3 md:grid-cols-3">
          <Panel title={tr('Upcoming reminders', 'आने वाले रिमाइंडर')} to="/app/tasks" kind="reminders" items={upcoming} empty={tr('None upcoming.', 'कोई नहीं।')} render={(r) => formatWhen(r.scheduledAt, prefs.language)} />
          <Panel title={tr('Pending tasks', 'बाक़ी कार्य')} to="/app/tasks?tab=tasks" kind="tasks" items={pending} empty={tr('No pending tasks.', 'कोई कार्य बाक़ी नहीं।')} render={(r) => (r.dueDate ? formatDay(r.dueDate, prefs.language) : tr('No due date', 'तारीख़ तय नहीं'))} />
          <Panel title={tr('Recent notes', 'हाल के नोट्स')} to="/app/tasks?tab=notes" kind="notes" items={data.notes} empty={tr('No notes yet.', 'अभी कोई नोट नहीं।')} render={(r) => formatWhen(r.createdAt, prefs.language)} />
        </div>
      )}
      <SystemStatus />
    </div>
  )
}
