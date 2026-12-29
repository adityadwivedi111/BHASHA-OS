import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { deleteReminder, formatWhen, listReminders } from '../lib/reminders'

export default function Tasks() {
  const { t, demo, prefs } = useApp()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  const refresh = useCallback(() => {
    setError('')
    listReminders(demo).then(setItems).catch((e) => { setItems([]); setError(e.message) })
  }, [demo])
  useEffect(refresh, [refresh])

  async function remove(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) return
    try {
      await deleteReminder(demo, item.reminderId)
      refresh()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('tasks')}</h1>
      <p className="text-sm text-muted">Reminders are listed here{demo ? ' and stored in this browser only' : ''}. Alerts and tasks are not built yet.</p>
      {error && <p role="alert" className="text-sm text-warn">{error} <button className="underline" onClick={refresh}>Retry</button></p>}
      {items === null && <p className="text-sm text-muted">Loading…</p>}
      {items?.length === 0 && !error && <p className="panel text-sm text-muted">No reminders yet. <Link className="underline" to="/app/assistant">Add one with the assistant</Link>.</p>}
      <ul className="space-y-2">
        {items?.map((r) => (
          <li key={r.reminderId} className="panel flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="break-words font-medium">{r.title}</p>
              <p className="text-sm text-muted">{formatWhen(r.scheduledAt, prefs.language)}</p>
            </div>
            <button className="btn" onClick={() => remove(r)} aria-label={`Delete ${r.title}`}><Trash2 size={16} /></button>
          </li>
        ))}
      </ul>
    </div>
  )
}
