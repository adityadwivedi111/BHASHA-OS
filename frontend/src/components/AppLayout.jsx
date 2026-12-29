import { Suspense, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Briefcase, FileText, History, Home, ListChecks, LogOut, Menu, MessageCircle, PanelLeftClose, PanelLeftOpen, Settings, X } from 'lucide-react'
import { useApp, useTr } from '../context/AppContext'
import { load, save } from '../lib/storage'

const NAV = [
  { to: '/app', key: 'home', icon: Home },
  { to: '/app/assistant', key: 'assistant', icon: MessageCircle },
  { to: '/app/documents', key: 'documents', icon: FileText },
  { to: '/app/tasks', key: 'tasks', icon: ListChecks },
  { to: '/app/business', key: 'business', icon: Briefcase },
  { to: '/app/history', key: 'history', icon: History },
  { to: '/app/settings', key: 'settings', icon: Settings },
]

const linkClass = ({ isActive }) =>
  `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm ${isActive ? 'bg-raised text-ink' : 'text-muted hover:text-ink'}`

export default function AppLayout() {
  const { t, demo, leave } = useApp()
  const [collapsed, setCollapsed] = useState(() => load('collapsed', false))
  const [more, setMore] = useState(false)
  const { pathname } = useLocation()
  const tr = useTr()
  const navigate = useNavigate()

  const toggle = () => { setCollapsed(!collapsed); save('collapsed', !collapsed) }
  const exit = async () => { await leave(); navigate('/') }
  const exitLabel = demo ? tr('Exit demo', 'डेमो से बाहर') : tr('Sign out', 'साइन आउट')

  return (
    <div className="flex min-h-dvh">
      <aside className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface p-3 md:flex ${collapsed ? 'w-[4.5rem]' : 'w-60'}`}>
        <button className="mb-4 flex min-h-11 items-center gap-3 px-3 text-muted" onClick={toggle} aria-label={collapsed ? tr('Expand sidebar', 'साइडबार खोलें') : tr('Collapse sidebar', 'साइडबार बंद करें')} aria-expanded={!collapsed}>
          {collapsed ? <PanelLeftOpen size={20} /> : <><PanelLeftClose size={20} /><span className="font-bold tracking-wide text-ink">BHASHA OS</span></>}
        </button>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map(({ to, key, icon: Icon }) => (
            <NavLink key={to} to={to} end className={linkClass} title={t(key)} aria-label={t(key)}>
              <Icon size={20} />{!collapsed && t(key)}
            </NavLink>
          ))}
        </nav>
        <button className="flex min-h-11 items-center gap-3 px-3 text-sm text-muted hover:text-ink" onClick={exit} aria-label={exitLabel}>
          <LogOut size={20} />{!collapsed && exitLabel}
        </button>
      </aside>

      <div className="min-w-0 flex-1 pb-20 md:pb-0">
        {demo && (
          <div role="status" className="border-b border-line px-4 py-2 text-center text-xs font-medium text-warn">
            {tr('DEMO MODE: no account. Records stay in this browser.', 'डेमो मोड: कोई खाता नहीं। रिकॉर्ड इसी ब्राउज़र में रहते हैं।')}
          </div>
        )}
        <motion.main key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-5xl p-4 md:p-8">
          <Suspense fallback={<p role="status" className="text-muted">{tr('Loading…', 'लोड हो रहा है…')}</p>}>
            <Outlet />
          </Suspense>
        </motion.main>
      </div>

      {more && (
        <div id="more-menu" className="fixed inset-x-3 bottom-20 z-20 rounded-xl border border-line bg-surface p-2 shadow-xl md:hidden">
          {NAV.slice(4).map(({ to, key, icon: Icon }) => (
            <NavLink key={to} to={to} className={linkClass} onClick={() => setMore(false)}><Icon size={20} />{t(key)}</NavLink>
          ))}
          <button className="flex min-h-11 w-full items-center gap-3 px-3 text-sm text-muted" onClick={exit}><LogOut size={20} />{exitLabel}</button>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.slice(0, 4).map(({ to, key, icon: Icon }) => (
          <NavLink key={to} to={to} end onClick={() => setMore(false)} className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] ${isActive ? 'text-cyan' : 'text-muted'}`}>
            <Icon size={20} />{t(key)}
          </NavLink>
        ))}
        <button className="flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] text-muted" onClick={() => setMore(!more)} aria-expanded={more} aria-controls="more-menu">
          {more ? <X size={20} /> : <Menu size={20} />}{t('more')}
        </button>
      </nav>
    </div>
  )
}
