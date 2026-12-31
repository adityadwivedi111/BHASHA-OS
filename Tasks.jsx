import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { useApp, useTr } from '../context/AppContext'
import { dayFromNow, deleteRecord, formatDay, formatWhen, idOf, listRecords, saveRecord, zone } from '../lib/records'

const TABS = {
  reminders: ['Reminders', 'रिमाइंडर'],
  tasks: ['Tasks', 'कार्य'],
  notes: ['Notes', 'नोट्स'],
}

const pad = (n) => String(n).padStart(2, '0')

function toDraft(kind, r) {
  if (kind === 'reminders') {
    const d = r ? new Date(r.scheduledAt) : null
    return {
      id: crypto.randomUUID(), title: r?.title ?? '', timezone: zone(),
      date: d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : dayFromNow(1),
      time: d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '09:00',
    }
  }
  if (kind === 'tasks') return { title: r?.title ?? '', description: r?.description ?? '', dueDate: r?.dueDate ?? '', status: r?.status ?? 'pending' }
  return { title: r?.title ?? '', content: r?.content ?? '' }
}

export default function Tasks() {
  const { demo, prefs } = useApp()
  const tr = useTr()
  const [params, setParams] = useSearchParams()
  const kind = TABS[params.get('tab')] ? params.get('tab') : 'reminders'
  const [loaded, setLoaded] = useState({ kind: null, items: [] })
  const [editor, setEditor] = useState(null) // { id, draft }
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const items = loaded.kind === kind ? loaded.items : null

  const refresh = useCallback(() => {
    let current = true
    setError('')
    listRecords(demo, kind)
      .then((list) => current && setLoaded({ kind, items: list }))
      .catch((e) => { if (current) { setLoaded({ kind, items: [] }); setError(e.message) } })
    return () => { current = false }
  }, [demo, kind])
  useEffect(refresh, [refresh])
  useEffect(() => setEditor(null), [kind])

  async function run(action) {
    setBusy(true); setError('')
    try { await action(); refresh(); return true } catch (e) { setError(e.message); return false } finally { setBusy(false) }
  }

  async function submit(e) {
    e.preventDefault()
    if (await run(() => saveRecord(demo, kind, editor.draft, editor.id))) setEditor(null)
  }

  const remove = (r) => window.confirm(`${tr('Delete', 'हटाएँ')} "${r.title}"?`) && run(() => deleteRecord(demo, kind, idOf(kind, r)))
  const toggle = (r) => run(() => saveRecord(demo, kind, { ...toDraft(kind, r), status: r.status === 'done' ? 'pending' : 'done' }, idOf(kind, r)))

  const field = (key, label, props = {}) => {
    const Tag = props.rows ? 'textarea' : 'input'
    return (
      <label className="block text-sm">{label}
        <Tag className={`field mt-1 ${props.rows ? 'py-2' : ''}`} value={editor.draft[key]} onChange={(e) => setEditor({ ...editor, draft: { ...editor.draft, [key]: e.target.value } })} {...props} />
      </label>
    )
  }

  const detail = (r) => kind === 'reminders' ? formatWhen(r.scheduledAt, prefs.language)
    : kind === 'tasks' ? [r.dueDate && `${tr('Due', 'अंतिम तारीख़')}: ${formatDay(r.dueDate, prefs.language)}`, r.description].filter(Boolean).join(' · ')
    : r.content

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{tr('Tasks & notes', 'कार्य और नोट्स')}</h1>
        <button className="btn btn-primary" onClick={() => setEditor({ id: null, draft: toDraft(kind) })}><Plus size={16} />{tr('Add', 'जोड़ें')}</button>
      </div>
      <div className="flex gap-2">
        {Object.entries(TABS).map(([id, label]) => (
          <button key={id} className={`btn ${id === kind ? '!border-cyan' : ''}`} aria-pressed={id === kind} onClick={() => setParams({ tab: id })}>{tr(...label)}</button>
        ))}
      </div>
      <p className="text-xs text-muted">
        {demo ? tr('Demo records stay in this browser only.', 'डेमो रिकॉर्ड केवल इसी ब्राउज़र में रहते हैं।') : tr('Saved to your account.', 'आपके खाते में सहेजे जाते हैं।')}
        {kind === 'reminders' && ` ${tr('Reminders do not ring yet.', 'रिमाइंडर अभी बजते नहीं हैं।')}`}
      </p>
      {error && <p role="alert" className="text-sm text-warn">{error} <button className="underline" onClick={refresh}>{tr('Reload', 'फिर लोड करें')}</button></p>}

      {editor && (
        <form className="panel space-y-3" onSubmit={submit}>
          {field('title', tr('Title', 'शीर्षक'), { required: true, maxLength: 200, autoFocus: true })}
          {kind === 'reminders' && <div className="grid gap-3 sm:grid-cols-2">{field('date', tr('Date', 'तारीख़'), { type: 'date', required: true })}{field('time', tr('Time', 'समय'), { type: 'time', required: true })}</div>}
          {kind === 'tasks' && <>{field('dueDate', tr('Due date (optional)', 'अंतिम तारीख़ (वैकल्पिक)'), { type: 'date' })}{field('description', tr('Description', 'विवरण'), { rows: 3, maxLength: 2000 })}</>}
          {kind === 'notes' && field('content', tr('Note', 'नोट'), { rows: 6, maxLength: 5000 })}
          <div className="flex gap-2">
            <button className="btn btn-primary" disabled={busy}>{tr('Save', 'सहेजें')}</button>
            <button type="button" className="btn" onClick={() => setEditor(null)}>{tr('Cancel', 'रद्द करें')}</button>
          </div>
        </form>
      )}

      {items === null && <p className="text-sm text-muted">{tr('Loading…', 'लोड हो रहा है…')}</p>}
      {items?.length === 0 && !error && <p className="panel text-sm text-muted">{tr('Nothing here yet. Use Add.', 'यहाँ अभी कुछ नहीं है। "जोड़ें" दबाएँ।')}</p>}
      <ul className="space-y-2">
        {items?.map((r) => (
          <li key={idOf(kind, r)} className="panel flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className={`break-words font-medium ${r.status === 'done' && kind === 'tasks' ? 'text-muted line-through' : ''}`}>{r.title}</p>
              <p className="whitespace-pre-wrap break-words text-sm text-muted">{detail(r)}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              {kind === 'tasks' && <button className="btn !px-3" disabled={busy} aria-pressed={r.status === 'done'} aria-label={`${tr('Done', 'पूरा')}: ${r.title}`} onClick={() => toggle(r)}><Check size={16} className={r.status === 'done' ? 'text-cyan' : ''} /></button>}
              <button className="btn !px-3" aria-label={`${tr('Edit', 'बदलें')}: ${r.title}`} onClick={() => setEditor({ id: idOf(kind, r), draft: toDraft(kind, r) })}><Pencil size={16} /></button>
              <button className="btn !px-3" disabled={busy} aria-label={`${tr('Delete', 'हटाएँ')}: ${r.title}`} onClick={() => remove(r)}><Trash2 size={16} /></button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
