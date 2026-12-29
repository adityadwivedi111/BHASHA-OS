import { useState } from 'react'
import { Bell } from 'lucide-react'
import { useTr } from '../context/AppContext'

export default function ConfirmCard({ proposal, demo, onConfirm, onCancel, busy, error }) {
  const tr = useTr()
  const [draft, setDraft] = useState(proposal)
  const field = (key, label, type) => (
    <label className="block text-sm">{label}
      <input className="field mt-1" type={type} required maxLength={200} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
    </label>
  )
  return (
    <form className="panel space-y-3 !border-cyan" onSubmit={(e) => { e.preventDefault(); onConfirm(draft) }}>
      <h2 className="flex items-center gap-2 font-semibold"><Bell size={18} className="text-cyan" />{tr('Proposed reminder · not saved yet', 'प्रस्तावित रिमाइंडर · अभी सहेजा नहीं गया')}</h2>
      {field('title', tr('Title', 'शीर्षक'), 'text')}
      <div className="grid gap-3 sm:grid-cols-2">{field('date', tr('Date', 'तारीख़'), 'date')}{field('time', tr('Time', 'समय'), 'time')}</div>
      <p className="text-xs text-muted">
        {tr('Timezone', 'समय क्षेत्र')}: {draft.timezone}. {demo ? tr('It will be saved in this browser only.', 'यह केवल इस ब्राउज़र में सहेजा जाएगा।') : tr('It will be saved to your account.', 'यह आपके खाते में सहेजा जाएगा।')} {tr('No alert rings yet.', 'अभी कोई अलार्म नहीं बजता।')}
      </p>
      {error && <p role="alert" className="text-sm text-warn">{error}</p>}
      <div className="flex gap-2">
        <button className="btn btn-primary" disabled={busy}>{busy ? tr('Saving…', 'सहेजा जा रहा है…') : tr('Confirm', 'पुष्टि करें')}</button>
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>{tr('Cancel', 'रद्द करें')}</button>
      </div>
    </form>
  )
}
