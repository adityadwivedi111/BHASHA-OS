import { createContext, useContext, useEffect, useState } from 'react'
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth, firebaseConfigured } from '../lib/firebase'
import { load, save } from '../lib/storage'
import { STRINGS } from '../lib/i18n'

const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

const DEFAULTS = { language: 'en', mode: 'citizen', theme: 'dark', speakReplies: true }
const EMPTY_CHAT = { log: [], pending: [], proposal: null }

export function useTr() {
  const { prefs } = useApp()
  return (en, hi) => (prefs.language === 'hi' ? hi : en)
}

export function AppProvider({ children }) {
  const [prefs, setPrefs] = useState(() => ({ ...DEFAULTS, ...load('prefs', {}) }))
  const [user, setUser] = useState(null)
  const [demo, setDemo] = useState(() => load('demo', false))
  const [authReady, setAuthReady] = useState(!firebaseConfigured)
  // Held in memory only: survives navigation, never written to storage.
  const [chat, setChat] = useState(EMPTY_CHAT)

  useEffect(() => {
    save('prefs', prefs)
    document.documentElement.dataset.theme = prefs.theme
    document.documentElement.lang = prefs.language
  }, [prefs])

  useEffect(() => {
    if (!auth) return
    let previous
    return onAuthStateChanged(auth, (next) => {
      if (previous !== undefined && previous !== next?.uid) setChat(EMPTY_CHAT)
      previous = next?.uid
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
    chat,
    setChat,
    demo: demo && !user,
    authReady,
    signedIn: Boolean(user) || demo,
    startDemo: () => { setDemo(true); save('demo', true) },
    signIn: (email, password) => signInWithEmailAndPassword(auth, email, password),
    register: (email, password) => createUserWithEmailAndPassword(auth, email, password),
    leave: async () => {
      setChat(EMPTY_CHAT)
      setDemo(false)
      save('demo', false)
      if (auth?.currentUser) await signOut(auth)
    },
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
