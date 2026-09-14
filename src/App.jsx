import React from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { ToastProvider } from './components/ui/Toast'
import { BulkProvider } from './lib/BulkContext'
import { isApiConfigured } from './lib/api'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import DashboardPage from './pages/DashboardPage'
import SinglePage from './pages/SinglePage'
import BulkPage from './pages/BulkPage'
import ResultsPage from './pages/ResultsPage'
import HistoryPage from './pages/HistoryPage'
import DemoPage from './pages/DemoPage'
import { PrivacyPage, TermsPage } from './pages/LegalPages'
import AboutPage from './pages/AboutPage'
import AccountPage from './pages/AccountPage'

function AuthGuard({ children }) {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-dvh bg-bg-base flex items-center justify-center" aria-busy="true">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden="true" />
          <p className="text-text-muted text-sm">Loading…</p>
        </div>
      </div>
    )
  }

  if (!session) return <Navigate to="/" replace />
  return children
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? ''
const MOCK_MODE = !SUPABASE_URL || SUPABASE_URL.includes('your-project')

function DashboardRoute() {
  const location = useLocation()
  return <DashboardPage key={location.key} />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      {/* Both are public: a locked-out user has no session by definition. */}
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password"  element={<ResetPasswordPage />} />
      {/* Public by necessity: someone deciding whether to sign up has to be
          able to read these BEFORE handing over an email address. */}
      <Route path="/about"   element={<AboutPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms"   element={<TermsPage />} />
      {/* key={location.key} forces a remount every time this route is entered,
          including clicking "Home" while already on it. Without it, the URL
          does not change, so React Router leaves the existing DashboardPage
          instance in place and whatever job was mid-run or just finished
          stays on screen -- the only way to clear it was to navigate away and
          back, which unmounts and remounts for real. location.key changes on
          every navigation React Router records, even a click to the current
          path, so this makes "click Home" behave the same as that detour. */}
      <Route path="/dashboard" element={<AuthGuard><DashboardRoute /></AuthGuard>} />
      <Route path="/single"    element={<AuthGuard><SinglePage /></AuthGuard>} />
      <Route path="/bulk"      element={<AuthGuard><BulkPage /></AuthGuard>} />
      <Route path="/results/:jobId" element={<AuthGuard><ResultsPage /></AuthGuard>} />
      <Route path="/history"   element={<AuthGuard><HistoryPage /></AuthGuard>} />
      <Route path="/demo"      element={<AuthGuard><DemoPage /></AuthGuard>} />
      <Route path="/account"   element={<AuthGuard><AccountPage /></AuthGuard>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function DevModeBanner() {
  const authMock = MOCK_MODE
  const apiMock = !isApiConfigured
  if (!authMock && !apiMock) return null

  return (
    <div
      className="fixed inset-x-0 z-40 px-4 py-2 text-xs text-center border-t bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px))] md:bottom-0"
    >
      {apiMock && (
        <div className="bg-orange-500/15 border-orange-500/40 text-orange-200 py-1.5 px-3 rounded mb-1">
          Pipeline offline - uploads are not processed. Add{' '}
          <code className="font-mono">VITE_API_URL=http://localhost:8000</code> to{' '}
          <code className="font-mono">.env.local</code>, run the backend, then restart Vite.
        </div>
      )}
      {authMock && (
        <div className="bg-indigo-500/10 border-indigo-500/30 text-indigo-300 py-1.5">
          Auth mock mode - accounts are stored in this browser only.
        </div>
      )}
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ToastProvider>
        <BulkProvider>
          <DevModeBanner />
          <AppRoutes />
        </BulkProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
