import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Send } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { api } from '../lib/api'
import { formatWhen, SAMPLE_TEXT, sampleProposal, saveReminder } from '../lib/reminders'

function ConfirmCard({ proposal, demo, onConfirm, onCancel, busy, error }) {
  const [draft, setDraft] = useState(proposal)
  const field = (key, label, type) => (
    <label className="block text-sm">{label}
      <input className="field mt-1" type={type} required maxLength={200} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
    </label>
  )
  return (
    <form className="panel space-y-3 !border-cyan" onSubmit={(e) => { e.preventDefault(); onConfirm(draft) }}>
      <h2 className="flex items-center gap-2 font-semibold"><Bell size={18} className="text-cyan" />Proposed reminder · not saved yet</h2>
      {field('title', 'Title', 'text')}
      <div className="grid gap-3 sm:grid-cols-2">{field('date', 'Date', 'date')}{field('time', 'Time', 'time')}</div>
      <p className="text-xs text-muted">Timezone: {draft.timezone}. {demo ? 'It will be saved in this browser only.' : 'It will be saved to your account.'} No alert rings yet.</p>
      {error && <p role="alert" className="text-sm text-warn">{error}</p>}
      <div className="flex gap-2">
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Confirm'}</button>
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  )
}

export default function Assistant() {
  const { t, demo, prefs } = useApp()
  const [health, setHealth] = useState(null)
  const [log, setLog] = useState([])
  const [text, setText] = useState('')
  const [pending, setPending] = useState([]) // user messages still awaiting details
  const [proposal, setProposal] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const end = useRef(null)

  useEffect(() => { api('/health').then(setHealth).catch(() => setHealth(false)) }, [])
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [log, proposal])

  const modelReady = Boolean(health?.capabilities?.language_model?.configured)
  const live = modelReady && (!demo || health.guest_ai)
  const say = (role, content, note) => setLog((l) => [...l, { role, content, note, at: new Date() }])

  async function send(e) {
    e.preventDefault()
    const message = text.trim()
    if (!message || busy) return
    const messages = [...pending, message].slice(-4)
    setText(''); setError(''); setProposal(null); setBusy(true)
    say('user', message)
    try {
      const out = await api('/assistant/message', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages, language: prefs.language, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      })
      say('assistant', out.reply)
      setPending(out.status === 'clarify' ? messages : [])
      setProposal(out.proposal)
    } catch (err) {
      setError(err instanceof TypeError ? 'No connection to the server.' : err.message)
      setText(message) // keep it so the person can retry
    } finally {
      setBusy(false)
    }
  }

  function runSample() {
    setError(''); setPending([])
    say('user', SAMPLE_TEXT, 'Sample')
    say('assistant', 'Please check this sample reminder and confirm.', 'Predefined sample output, not AI')
    setProposal(sampleProposal())
  }

  async function confirm(draft) {
    setBusy(true); setError('')
    try {
      const saved = await saveReminder(demo, draft)
      setProposal(null)
      const when = formatWhen(saved.scheduledAt, prefs.language)
      say('assistant', prefs.language === 'hi' ? `रिमाइंडर सहेज लिया गया: ${saved.title}, ${when}` : `Reminder saved: ${saved.title}, ${when}`)
    } catch (err) {
      setError(err instanceof TypeError ? 'No connection. Nothing was saved.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  const cancel = () => { setProposal(null); setError(''); say('assistant', prefs.language === 'hi' ? 'रद्द कर दिया। कुछ भी सहेजा नहीं गया।' : 'Cancelled. Nothing was saved.') }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{t('assistant')}</h1>
        {log.length > 0 && <button className="btn" onClick={() => { setLog([]); setPending([]); setProposal(null); setError('') }}>New conversation</button>}
      </div>
      <p className="text-sm text-muted">
        {health === null ? 'Checking the server…'
          : live ? `Text you send is processed by Google Gemini. Do not include sensitive information.${demo ? ' Demo mode: reminders stay in this browser.' : ''}`
          : 'Live understanding is not available here. You can still try the labelled sample.'}
        {' '}<Link className="underline" to="/app/tasks">See saved reminders</Link>
      </p>
      <div role="log" className="space-y-2">
        {log.map((m, i) => (
          <div key={i} className={`max-w-[85%] rounded-xl border border-line px-4 py-2 text-sm ${m.role === 'user' ? 'ml-auto bg-raised' : 'bg-surface'}`}>
            <p>{m.content}</p>
            <p className="mt-1 text-[11px] text-muted">{m.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}{m.note && ` · ${m.note}`}</p>
          </div>
        ))}
        {busy && !proposal && <p className="text-sm text-muted">Thinking…</p>}
      </div>
      {proposal && <ConfirmCard key={proposal.id} proposal={proposal} demo={demo} busy={busy} error={error} onConfirm={confirm} onCancel={cancel} />}
      {error && !proposal && <p role="alert" className="text-sm text-warn">{error}</p>}
      {demo && health !== null && !live && <button className="btn" onClick={runSample}>Try sample instruction</button>}
      {live && (
        <form onSubmit={send} className="flex gap-2">
          <input className="field" aria-label="Your instruction" placeholder="Kal subah 9 baje bijli bill ki yaad dilana" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn btn-primary" disabled={busy || !text.trim()} aria-label="Send"><Send size={18} /></button>
        </form>
      )}
      <div ref={end} />
    </div>
  )
}
