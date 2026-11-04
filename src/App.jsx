import React, { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { useTheme } from './hooks/useTheme'
import { ToastProvider } from './components/ui/Toast'
import { BulkProvider } from './lib/BulkContext'
import { AnalysisProvider } from './lib/AnalysisContext'
import { isApiConfigured } from './lib/api'
import { ConnectionNotice } from './components/ui/ConnectionNotice'
import { useProcessingMode } from './device/mode'
import { Skeleton, SkeletonCard } from './components/ui/Skeleton'
// The login page is where everyone lands, so it stays in the main bundle.
import LoginPage from './pages/LoginPage'

// Every other page is split into its own file and downloaded only when someone
// navigates to it. Before this the whole app shipped as a single 664 KB
// JavaScript file, so opening the login screen also downloaded Inside ACRA,
// Bulk, Storage and the rest before anything could appear.
const RegisterPage       = lazy(() => import('./pages/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'))
const ResetPasswordPage  = lazy(() => import('./pages/ResetPasswordPage'))
const DashboardPage      = lazy(() => import('./pages/DashboardPage'))
const BulkPage           = lazy(() => import('./pages/BulkPage'))
const ResultsPage        = lazy(() => import('./pages/ResultsPage'))
const HistoryPage        = lazy(() => import('./pages/HistoryPage'))
const DemoPage           = lazy(() => import('./pages/DemoPage'))
const AboutPage          = lazy(() => import('./pages/AboutPage'))
const AccountPage        = lazy(() => import('./pages/AccountPage'))
// LegalPages exports two named components rather than a default one.
const PrivacyPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.PrivacyPage })))
const TermsPage   = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.TermsPage })))

function PageLoading() {
  return (
    <div className="min-h-full bg-bg-base p-5 sm:p-8" aria-busy="true" role="status" aria-label="Loading ACRA">
      <div className="max-w-5xl mx-auto space-y-7">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" />
        <div className="grid sm:grid-cols-2 gap-4"><SkeletonCard /><SkeletonCard /></div>
      </div>
    </div>
  )
}

function AuthGuard({ children }) {
  const { session, loading } = useAuth()
  const mode = useProcessingMode()
  const location = useLocation()
  // Local workspace access grants no cloud session or server permissions.
  if (mode === 'device' && location.pathname !== '/demo') return children

  if (loading) {
    return <PageLoading />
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
    <Suspense fallback={<PageLoading />}>
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/device" element={<Navigate to="/account" replace />} />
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
          including clicking "Home" while already on it -- without it the URL
          does not change, so React Router leaves the page instance in place.
          The analysis state itself now lives in AnalysisProvider so a run
          survives navigation; DashboardPage clears its own slot on mount
          (unless it is mid-run), which is what the remount triggers. */}
      <Route path="/dashboard" element={<AuthGuard><DashboardRoute /></AuthGuard>} />
      {/* Single Analysis was folded into the dashboard; old links land there. */}
      <Route path="/single"    element={<Navigate to="/dashboard" replace />} />
      <Route path="/bulk"      element={<AuthGuard><BulkPage /></AuthGuard>} />
      <Route path="/results/:jobId" element={<AuthGuard><ResultsPage /></AuthGuard>} />
      <Route path="/history"   element={<AuthGuard><HistoryPage /></AuthGuard>} />
      <Route path="/demo"      element={<AuthGuard><DemoPage /></AuthGuard>} />
      <Route path="/account"   element={<AuthGuard><AccountPage /></AuthGuard>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  )
}

function DevModeBanner() {
  const authMock = MOCK_MODE
  const apiMock = !isApiConfigured
  if (import.meta.env.VITE_OFFLINE_DEMO === 'true') return (
    <div role="status" className="fixed inset-x-0 z-40 px-4 py-2 text-xs text-center bg-bg-elevated border-t border-border-default text-text-primary bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px))] md:bottom-0">
      Local offline backup: v124 processing on this laptop. Cloud accounts and cloud Storage are separate.
    </div>
  )
  if (!authMock && !apiMock) return null

  return (
    <div
      className="fixed inset-x-0 z-40 px-4 py-2 text-xs text-center border-t bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px))] md:bottom-0"
    >
      {apiMock && (
        <div className="bg-orange-500/15 border-orange-500/40 text-fail py-1.5 px-3 rounded mb-1">
          Pipeline offline - uploads are not processed. Add{' '}
          <code className="font-mono">VITE_API_URL=http://localhost:8000</code> to{' '}
          <code className="font-mono">.env.local</code>, run the backend, then restart Vite.
        </div>
      )}
      {authMock && (
        <div className="bg-indigo-500/10 border-indigo-500/30 text-info py-1.5">
          Auth mock mode - accounts are stored in this browser only.
        </div>
      )}
    </div>
  )
}

export default function App() {
  useTheme()
  const mode = useProcessingMode()
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div className="h-dvh flex flex-col overflow-hidden">
        <ConnectionNotice />
        <div className="flex-1 min-h-0 overflow-y-auto">
          <ToastProvider>
            <BulkProvider key={mode}>
              <AnalysisProvider>
                <DevModeBanner />
                <AppRoutes />
              </AnalysisProvider>
            </BulkProvider>
          </ToastProvider>
        </div>
      </div>
    </BrowserRouter>
  )
}
