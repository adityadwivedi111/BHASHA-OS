import { lazy, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import './index.css'
import AppLayout from './components/AppLayout'
import { AppProvider, useApp } from './context/AppContext'
import { Landing, Login, Onboarding } from './pages/Public'
import { Business, HistoryPage, SettingsPage } from './pages/Workspace'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Assistant = lazy(() => import('./pages/Assistant'))
const Documents = lazy(() => import('./pages/Documents'))
const Tasks = lazy(() => import('./pages/Tasks'))

function Protected({ children }) {
  const { authReady, signedIn } = useApp()
  const location = useLocation()
  if (!authReady) return <p role="status" className="p-8 text-muted">Loading…</p>
  return signedIn ? children : <Navigate to="/login" replace state={{ from: location.pathname }} />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppProvider>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/login" element={<Login />} />
            <Route path="/app" element={<Protected><AppLayout /></Protected>}>
              <Route index element={<Dashboard />} />
              <Route path="assistant" element={<Assistant />} />
              <Route path="documents" element={<Documents />} />
              <Route path="tasks" element={<Tasks />} />
              <Route path="business" element={<Business />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </MotionConfig>
    </AppProvider>
  </StrictMode>,
)
