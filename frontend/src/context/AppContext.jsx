import { createContext, useContext, useEffect, useState } from 'react'
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth, firebaseConfigured } from '../lib/firebase'
import { load, save } from '../lib/storage'
import { STRINGS } from '../lib/i18n'

const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

const DEFAULTS = { language: 'en', mode: 'citizen', theme: 'dark' }

export function AppProvider({ children }) {
  const [prefs, setPrefs] = useState(() => ({ ...DEFAULTS, ...load('prefs', {}) }))
  const [user, setUser] = useState(null)
  const [demo, setDemo] = useState(() => load('demo', false))
  const [authReady, setAuthReady] = useState(!firebaseConfigured)

  useEffect(() => {
    save('prefs', prefs)
    document.documentElement.dataset.theme = prefs.theme
    document.documentElement.lang = prefs.language
  }, [prefs])

  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (next) => {
      setUser(next)
      setAuthReady(true)
      // A signed-in account is never also in demo mode.
      if (next) { setDemo(false); save('demo', false) }
    })
  }, [])

  const value = {
    prefs,
    setPrefs: (patch) => setPrefs((p) => ({ ...p, ...patch })),
    t: (key) => STRINGS[prefs.language]?.[key] ?? STRINGS.en[key],
    user,
    demo: demo && !user,
    authReady,
    signedIn: Boolean(user) || demo,
    startDemo: () => { setDemo(true); save('demo', true) },
    signIn: (email, password) => signInWithEmailAndPassword(auth, email, password),
    register: (email, password) => createUserWithEmailAndPassword(auth, email, password),
    leave: async () => {
      setDemo(false)
      save('demo', false)
      if (auth?.currentUser) await signOut(auth)
    },
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
