// One interface for reminders, tasks and notes.
// Demo records stay in this browser; signed-in records go through the API.
import { api } from './api'
import { load, save } from './storage'

const ID = { reminders: 'reminderId', tasks: 'taskId', notes: 'noteId' }
const storeKey = (kind) => (kind === 'reminders' ? 'demoReminders' : `demo.${kind}`)
const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
export const idOf = (kind, record) => record[ID[kind]]
export const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

function sorted(kind, list) {
  return [...list].sort((a, b) => (kind === 'reminders' ? a.scheduledAt.localeCompare(b.scheduledAt) : b.createdAt.localeCompare(a.createdAt)))
}

export async function listRecords(demo, kind) {
  return demo ? sorted(kind, load(storeKey(kind), [])) : api(`/${kind}`)
}

function demoReminder(id, p) {
  const when = new Date(`${p.date}T${p.time}`)
  if (!(when > new Date())) throw new Error('That time has already passed.')
  return { reminderId: id, title: p.title.trim(), scheduledAt: when.toISOString(), status: 'pending' }
}

// Creates when `id` is empty, otherwise updates that record.
export async function saveRecord(demo, kind, draft, id) {
  const reminder = kind === 'reminders'
  if (!demo) {
    if (reminder && !id) return api('/assistant/execute', json('POST', { ...draft, tool: 'create_reminder' }))
    return api(id ? `/${kind}/${id}` : `/${kind}`, json(id ? 'PUT' : 'POST', draft))
  }
  if (!reminder && !draft.title.trim()) throw new Error('Enter a title.')
  const list = load(storeKey(kind), [])
  const recordId = id || draft.id || crypto.randomUUID()
  const old = list.find((r) => idOf(kind, r) === recordId)
  const record = reminder
    ? demoReminder(recordId, draft)
    : { createdAt: new Date().toISOString(), ...old, ...draft, title: draft.title.trim(), [ID[kind]]: recordId }
  save(storeKey(kind), [...list.filter((r) => idOf(kind, r) !== recordId), record])
  return record
}

export async function deleteRecord(demo, kind, id) {
  if (!demo) return api(`/${kind}/${id}`, { method: 'DELETE' })
  save(storeKey(kind), load(storeKey(kind), []).filter((r) => idOf(kind, r) !== id))
}

const locale = (language) => (language === 'hi' ? 'hi-IN' : 'en-IN')
export const formatWhen = (iso, language) => new Date(iso).toLocaleString(locale(language), { dateStyle: 'medium', timeStyle: 'short' })
export const formatDay = (day, language) => new Date(`${day}T00:00`).toLocaleDateString(locale(language), { dateStyle: 'medium' })

export function dayFromNow(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// Fixed demo example. No AI is involved, and the screen says so.
export const SAMPLE_TEXT = 'Kal subah 9 baje mujhe electricity bill jama karne ki yaad dilana.'
export const sampleProposal = (title = 'Electricity bill jama karna', date = dayFromNow(1)) => ({
  id: crypto.randomUUID(), tool: 'create_reminder', title, date, time: '09:00', timezone: zone(),
})
