import { useNavigate } from 'react-router-dom'
import { Briefcase, History } from 'lucide-react'
import EmptyState from '../components/EmptyState'
import Preferences from '../components/Preferences'
import { useApp, useTr } from '../context/AppContext'

function Title({ children }) {
  return <h1 className="mb-5 text-2xl font-bold">{children}</h1>
}

export function Business() {
  const tr = useTr()
  return <><Title>{tr('Business', 'व्यापार')}</Title><EmptyState icon={Briefcase} title={tr('No records yet', 'अभी कोई रिकॉर्ड नहीं')} phase="4">{tr('Sales, expenses and daily totals will come only from records you add.', 'बिक्री, ख़र्च और दिन का योग केवल आपके जोड़े रिकॉर्ड से बनेगा।')}</EmptyState></>
}

export function HistoryPage() {
  const tr = useTr()
  return <><Title>{tr('History', 'इतिहास')}</Title><EmptyState icon={History} title={tr('Saved history is not available', 'सहेजा इतिहास उपलब्ध नहीं')} phase="4">{tr('Your current chat stays in the Assistant until you reload or sign out.', 'मौजूदा बातचीत पेज दोबारा लोड करने या साइन आउट करने तक सहायक में रहती है।')}</EmptyState></>
}

export function SettingsPage() {
  const { prefs, setPrefs, user, demo, leave } = useApp()
  const tr = useTr()
  const navigate = useNavigate()
  const toggle = (label, checked, onChange) => (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input type="checkbox" className="size-5" checked={checked} onChange={(e) => onChange(e.target.checked)} />{label}
    </label>
  )
  return (
    <div className="space-y-4">
      <Title>{tr('Settings', 'सेटिंग्स')}</Title>
      <section className="panel space-y-4">
        <Preferences />
        {toggle(tr('Light theme', 'हल्की थीम'), prefs.theme === 'light', (on) => setPrefs({ theme: on ? 'light' : 'dark' }))}
        {toggle(tr('Speak assistant replies', 'सहायक के जवाब बोलकर सुनाएँ'), prefs.speakReplies, (on) => setPrefs({ speakReplies: on }))}
      </section>
      <section className="panel">
        <h2 className="font-semibold">{tr('Account', 'खाता')}</h2>
        <p className="my-2 text-sm text-muted">{demo ? tr('Demo mode: you are not signed in.', 'डेमो मोड: आप साइन इन नहीं हैं।') : user?.email}</p>
        <button className="btn" onClick={async () => { await leave(); navigate('/') }}>{demo ? tr('Exit demo', 'डेमो से बाहर') : tr('Sign out', 'साइन आउट')}</button>
      </section>
    </div>
  )
}
