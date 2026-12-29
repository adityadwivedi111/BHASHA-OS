// Small per-browser preferences only. Records and drafts use IndexedDB/Firestore later.
export function load(key, fallback) {
  try {
    const value = localStorage.getItem(`bhasha.${key}`)
    return value === null ? fallback : JSON.parse(value)
  } catch {
    return fallback
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(`bhasha.${key}`, JSON.stringify(value))
  } catch {
    /* private browsing: the preference lasts for this visit only */
  }
}
