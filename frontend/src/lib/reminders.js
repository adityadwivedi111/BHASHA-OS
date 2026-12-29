// Demo reminders stay in this browser; signed-in reminders go through the API.
import { api } from './api'
import { load, save } from './storage'

export const sortByTime = (list) => [...list].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))

export async function listReminders(demo) {
  return demo ? sortByTime(load('demoReminders', [])) : api('/reminders')
}

export async function saveReminder(demo, p) {
  if (!demo) {
    return api('/assistant/execute', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) })
  }
  const when = new Date(`${p.date}T${p.time}`)
  if (!(when > new Date())) throw new Error('That time has already passed.')
  const record = { reminderId: p.id, title: p.title.trim(), scheduledAt: when.toISOString(), status: 'pending' }
  save('demoReminders', [...load('demoReminders', []).filter((r) => r.reminderId !== p.id), record])
  return record
}

export async function deleteReminder(demo, id) {
  if (!demo) return api(`/reminders/${id}`, { method: 'DELETE' })
  save('demoReminders', load('demoReminders', []).filter((r) => r.reminderId !== id))
}

export const formatWhen = (iso, language) =>
  new Date(iso).toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' })

// Fixed demo example. No AI is involved, and the screen says so.
export const SAMPLE_TEXT = 'Kal subah 9 baje mujhe electricity bill jama karne ki yaad dilana.'

export function sampleProposal() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  const pad = (n) => String(n).padStart(2, '0')
  return {
    id: crypto.randomUUID(), tool: 'create_reminder', title: 'Electricity bill jama karna',
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: '09:00',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }
}
