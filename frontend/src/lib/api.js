import { auth } from './firebase'

const BASE = import.meta.env.VITE_API_BASE_URL || ''

export async function api(path, options = {}) {
  const token = await auth?.currentUser?.getIdToken()
  const res = await fetch(`${BASE}/api${path}`, {
    ...options,
    headers: { ...options.headers, ...(token && { Authorization: `Bearer ${token}` }) },
  })
  const body = await res.json().catch(() => null)
  if (!res.ok || !body?.ok) throw new Error(body?.error?.message || `Request failed (${res.status})`)
  return body.data
}
