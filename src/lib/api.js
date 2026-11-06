import axios from 'axios'
import { supabase, SUPABASE_CONFIGURED } from './supabase'
import { PROCESS_TIMEOUT_MS, canProcessOffline, uploadState } from './connection'
import { getProcessingMode } from '../device/mode'
import { processDeviceImage, getDeviceJobs, getDeviceJob, deleteDeviceJob } from '../device/jobs'
import { deviceMetricRow, metricsCsv } from './metricsExport'

const API_URL = import.meta.env.VITE_API_URL ?? ''
export const isApiConfigured =
  Boolean(API_URL) && !API_URL.includes('your-render-backend')
const API_CONFIGURED = isApiConfigured

export function passesDeImprovement(metrics) {
  if (!metrics) return false
  if (metrics.pass_de_improvement != null) return Boolean(metrics.pass_de_improvement)
  if ((metrics.conflicts_found ?? 0) === 0) return true
  if ((metrics.delta_e_improvement ?? 0) > 15) return true
  if ((metrics.de_after_mean ?? 0) >= 20) return true
  return false
}

export function passesResolution(metrics) {
  if (!metrics) return false
  // === true, not Boolean(): the backend field is a bool whose name reads
  // like a rate, and Boolean(0.5) would be true. This fails safe instead.
  if (metrics.pass_resolution_rate != null) return metrics.pass_resolution_rate === true
  if ((metrics.conflicts_found ?? 0) === 0) return true
  return (metrics.conflict_resolution_rate ?? 0) > 0.8
}

// Presentation tier for the resolution card. The underlying rate stays honest;
// this only decides whether a below-target run reads as a flat failure or as a
// partial, budget-limited result. On a conflict-dense image a pair that the
// naturalness budget (chroma <= 8, mean ΔE00 < 12) cannot afford to separate
// is an expected outcome, not a pipeline fault.
//   'pass'    -> meets target (or no conflicts)
//   'limited' -> below target, but the image is dense enough that some
//                naturalness-limited leftovers are expected
//   'fail'    -> below target on a sparse image, or no conflicts resolved
const RESOLUTION_DENSE_IMAGE = 4 // conflicts_found at/above which we soften wording
export function resolutionStatus(metrics) {
  if (!metrics) return 'fail'
  if (passesResolution(metrics)) return 'pass'
  const found = metrics.conflicts_found ?? 0
  const resolved = metrics.conflict_resolution_rate ?? 0
  if (found >= RESOLUTION_DENSE_IMAGE && resolved > 0) return 'limited'
  return 'fail'
}

export function passesNaturalness(metrics) {
  if (!metrics) return false
  if (metrics.pass_naturalness != null) return Boolean(metrics.pass_naturalness)
  return (metrics.naturalness_preservation ?? 999) < 12
}

// ---------------------------------------------------------------------------
// Mock API - used when backend URL is not configured
// ---------------------------------------------------------------------------
const MOCK_JOBS_KEY = 'acra_mock_jobs'

function getMockJobs() {
  try { return JSON.parse(localStorage.getItem(MOCK_JOBS_KEY) ?? '[]') } catch { return [] }
}
function saveMockJobs(jobs) {
  localStorage.setItem(MOCK_JOBS_KEY, JSON.stringify(jobs))
}

function makeMockJob({ file, cvd_type, severity }) {
  const id = 'mock-' + Date.now()
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  const preview = URL.createObjectURL(file)
  return {
    job_id: id,
    cvd_type,
    severity,
    created_at: new Date().toISOString(),
    expires_at: expires,
    original_url: preview,
    corrected_url: preview, // same image - no real processing
    metrics: {
      delta_e_improvement: 18.4,
      conflict_resolution_rate: 0.87,
      naturalness_preservation: 9.2,
      boxes_detected: 3,
      conflicts_found: 2,
      auto_clusters: 8,
      inference_ms: 412,
    },
    boxes: [
      { x1: 40, y1: 30, x2: 200, y2: 100, class: 'roi-color',  conf: 0.91 },
      { x1: 220, y1: 60, x2: 380, y2: 150, class: 'roi-object', conf: 0.78 },
      { x1: 10, y1: 10, x2: 60, y2: 60, class: 'roi-text',     conf: 0.65 },
    ],
  }
}

const mockApi = {
  async processImage(args) {
    await new Promise((r) => setTimeout(r, 1200)) // simulate latency
    const job = makeMockJob(args)
    const jobs = getMockJobs()
    jobs.unshift(job)
    saveMockJobs(jobs)
    return job
  },
  async getJobs() {
    return getMockJobs()
  },
  async getJob(jobId) {
    const jobs = getMockJobs()
    const job = jobs.find((j) => j.job_id === jobId)
    if (!job) { const e = new Error('Not found'); e.response = { status: 404 }; throw e }
    return job
  },
  async deleteJob(jobId) {
    const jobs = getMockJobs().filter((j) => j.job_id !== jobId)
    saveMockJobs(jobs)
    return {}
  },
  async getHealth() {
    return { status: 'ok', model_loaded: true, uptime_seconds: 0 }
  },
}

// ---------------------------------------------------------------------------
// Real Axios API
// ---------------------------------------------------------------------------
const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
})

api.interceptors.request.use(async (config) => {
  // Real Supabase session only when configured; otherwise mock localStorage auth.
  if (SUPABASE_CONFIGURED) {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.access_token) {
        config.headers.Authorization = `Bearer ${session.access_token}`
        return config
      }
    } catch { /* Continue without a session; the server validates authentication. */ }
  }

  const raw = localStorage.getItem('acra_mock_session')
  if (raw) {
    try {
      const s = JSON.parse(raw)
      if (s?.access_token) config.headers.Authorization = `Bearer ${s.access_token}`
    } catch { /* Ignore malformed cached session data. */ }
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401 && !window.location.search.includes('expired')) {
      localStorage.removeItem('acra_mock_session')
      if (SUPABASE_CONFIGURED) {
        try { await supabase.auth.signOut() } catch { /* Redirect to sign-in even if remote sign-out fails. */ }
      }
      window.location.href = '/?expired=1'
    }
    return Promise.reject(error)
  }
)

// ---------------------------------------------------------------------------
// Exported functions - route to mock or real depending on config
// ---------------------------------------------------------------------------
// `signal` is an AbortController signal. Axios passes it straight to the
// underlying request, so aborting it kills the upload mid-flight instead of
// waiting for the server to answer -- that is what makes "Pause" in a batch
// stop now rather than after the current image finishes.
export async function processImage(args, { signal, onUploadProgress, onDeviceProgress } = {}) {
  if (getProcessingMode() === 'device') return processDeviceImage(args, { signal, onDeviceProgress })
  if (!API_CONFIGURED) {
    throw new Error(
      'Backend not connected. Create .env.local with VITE_API_URL=http://localhost:8000, start the FastAPI server, then restart npm run dev.'
    )
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false
      && !canProcessOffline(API_URL, window.location.href)) {
    throw Object.assign(new Error('Offline'), { code: 'ERR_OFFLINE' })
  }
  const { file, cvd_type, severity, conf_threshold, seg_soft = 3.0 } = args
  const form = new FormData()
  form.append('image', file)
  form.append('cvd_type', cvd_type)
  form.append('severity', severity)
  form.append('conf_threshold', conf_threshold)
  form.append('seg_soft', seg_soft)
  const { data } = await api.post('/process', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: PROCESS_TIMEOUT_MS,
    signal,
    onUploadProgress: onUploadProgress ? (event) => onUploadProgress(uploadState(event)) : undefined,
  })
  return data
}

export async function getJobs() {
  if (getProcessingMode() === 'device') return getDeviceJobs()
  if (!API_CONFIGURED) return mockApi.getJobs()
  const { data } = await api.get('/jobs')
  return data
}

function saveBlob(blob, filename) {
  const objectUrl = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = objectUrl
    a.download = filename
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  }
}

// Backend export of every stored image: failed runs and no-conflict images
// are rows, not filters. Pass jobId to download one result instead.
export async function downloadMetricsExport({ format = 'csv', jobId } = {}) {
  if (!['csv', 'json'].includes(format)) throw new Error('Choose CSV or JSON.')
  const ext = format
  const name = jobId ? `acra-${jobId}-metrics.${ext}` : `acra-metrics.${ext}`
  if (jobId?.startsWith('device-') || (!jobId && getProcessingMode() === 'device')) {
    const jobs = jobId ? [await getDeviceJob(jobId)] : await getDeviceJobs()
    const rows = jobs.map(deviceMetricRow)
    const body = format === 'json' ? JSON.stringify(rows, null, 2) : metricsCsv(rows)
    saveBlob(new Blob([body], { type: format === 'json' ? 'application/json' : 'text/csv;charset=utf-8' }), name)
    return
  }
  if (!API_CONFIGURED) {
    throw new Error('Backend not connected.')
  }
  const path = jobId ? `/jobs/${jobId}/metrics` : '/metrics/export'
  const { data } = await api.get(path, {
    params: { format },
    responseType: 'blob',
    timeout: 60000,
  })
  saveBlob(data, name)
}

export async function getJob(jobId, config = {}) {
  if (jobId.startsWith('device-')) return getDeviceJob(jobId)
  if (!API_CONFIGURED) return mockApi.getJob(jobId)
  const { data } = await api.get(`/jobs/${jobId}`, config)
  return data
}

export async function deleteJob(jobId) {
  if (jobId.startsWith('device-')) return deleteDeviceJob(jobId)
  if (!API_CONFIGURED) return mockApi.deleteJob(jobId)
  const { data } = await api.delete(`/jobs/${jobId}`)
  return data
}

// Erases every job, image and record belonging to the signed-in user, then the
// login itself. There is no undo -- the caller must confirm before calling.
export async function deleteAccount() {
  if (!API_CONFIGURED) return { deleted: true, jobs_removed: 0 }
  const { data } = await api.delete('/account')
  return data
}

export async function getHealth() {
  if (!API_CONFIGURED) return mockApi.getHealth()
  const { data } = await api.get('/health')
  return data
}

// ---------------------------------------------------------------------------
// Test-runs (permanent diagnostic store)
// ---------------------------------------------------------------------------
const MOCK_TEST_RUNS_KEY = 'acra_mock_test_runs'

function getMockTestRuns() {
  try { return JSON.parse(localStorage.getItem(MOCK_TEST_RUNS_KEY) ?? '[]') } catch { return [] }
}
function saveMockTestRuns(runs) {
  localStorage.setItem(MOCK_TEST_RUNS_KEY, JSON.stringify(runs))
}



function computeMockAnalytics(runs) {
  if (!runs.length) return { total: 0, runs: [] }
  const avg  = (vals) => vals.reduce((a, b) => a + b, 0) / vals.length
  const de   = runs.map(r => r.metrics.delta_e_improvement)
  const res  = runs.map(r => r.metrics.conflict_resolution_rate)
  const nat  = runs.map(r => r.metrics.naturalness_preservation)
  return {
    total: runs.length,
    averages:   { de_improvement: avg(de), conflict_resolution: avg(res), naturalness: avg(nat) },
    minimums:   { de_improvement: Math.min(...de), conflict_resolution: Math.min(...res), naturalness: Math.min(...nat) },
    maximums:   { de_improvement: Math.max(...de), conflict_resolution: Math.max(...res), naturalness: Math.max(...nat) },
    pass_rates: {
      de_improvement:      runs.filter(r => passesDeImprovement(r.metrics)).length / runs.length,
      conflict_resolution: runs.filter(r => passesResolution(r.metrics)).length / runs.length,
      naturalness:         runs.filter(r => passesNaturalness(r.metrics)).length / runs.length,
    },
    targets: { de_improvement: 15, conflict_resolution: 0.80, naturalness: 12 },
    runs,
  }
}

export async function createTestRun(args) {
  if (!API_CONFIGURED) {
    throw new Error(
      'Backend not connected. Create .env.local with VITE_API_URL=http://localhost:8000, start the FastAPI server, then restart npm run dev.'
    )
  }
  const { file, cvd_type, severity, conf_threshold } = args
  const form = new FormData()
  form.append('image', file)
  form.append('cvd_type', cvd_type)
  form.append('severity', severity)
  form.append('conf_threshold', conf_threshold)
  const { data } = await api.post('/test-runs', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: PROCESS_TIMEOUT_MS,
  })
  return data
}

export async function getTestAnalytics() {
  if (!API_CONFIGURED) return computeMockAnalytics(getMockTestRuns())
  const { data } = await api.get('/test-runs/analytics')
  return data
}

export async function getTestRuns() {
  if (!API_CONFIGURED) return getMockTestRuns()
  const { data } = await api.get('/test-runs')
  return data
}

export async function deleteTestRun(runId) {
  if (!API_CONFIGURED) {
    saveMockTestRuns(getMockTestRuns().filter(r => r.run_id !== runId))
    return {}
  }
  const { data } = await api.delete(`/test-runs/${runId}`)
  return data
}

export async function clearTestRuns() {
  if (!API_CONFIGURED) { saveMockTestRuns([]); return {} }
  const { data } = await api.delete('/test-runs')
  return data
}

export default api
