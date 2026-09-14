import React, { useState, useEffect } from 'react'
import { Clock, Download } from 'lucide-react'
import { downloadFile } from '../../lib/downloadFile'

const listeners = new Set()
let intervalId = null

function subscribe(fn) {
  listeners.add(fn)
  if (!intervalId) {
    intervalId = setInterval(() => {
      listeners.forEach((listener) => listener())
    }, 1000)
  }
  return () => {
    listeners.delete(fn)
    if (listeners.size === 0 && intervalId) {
      clearInterval(intervalId)
      intervalId = null
    }
  }
}

export function isExpired(expiresAt) {
  return Boolean(expiresAt) && new Date(expiresAt) < Date.now()
}

/** True when images will expire within 2 hours (and not already gone). */
export function isExpiringSoon(expiresAt, withinMs = 2 * 60 * 60 * 1000) {
  if (!expiresAt) return false
  const diff = new Date(expiresAt) - Date.now()
  return diff > 0 && diff <= withinMs
}

function getTimeLeft(expiresAt) {
  const diff = new Date(expiresAt) - Date.now()
  if (diff <= 0) return null
  const totalSeconds = Math.floor(diff / 1000)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return { h, m, s, totalSeconds, diff }
}

export function ExpiryCountdown({ expiresAt }) {
  const [, setTick] = useState(0)

  useEffect(() => subscribe(() => setTick((n) => n + 1)), [])

  const timeLeft = getTimeLeft(expiresAt)

  if (!timeLeft) {
    return (
      <span className="text-text-muted text-xs font-medium">
        Expired
      </span>
    )
  }

  const { h, m, s, totalSeconds } = timeLeft

  let text
  let colorClass

  if (totalSeconds > 7200) {
    text = `Expires in ${h}h ${m}m`
    colorClass = 'text-text-muted'
  } else if (totalSeconds > 3600) {
    text = `Expires in ${h}h ${m}m - download soon`
    colorClass = 'text-amber-400'
  } else if (totalSeconds > 120) {
    text = `Expires in ${m}m ${s}s`
    colorClass = 'text-amber-400'
  } else {
    text = `Expires in ${s}s`
    colorClass = 'text-orange-400'
  }

  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${colorClass}`}>
      <Clock size={12} aria-hidden="true" />
      {text}
    </span>
  )
}

/** Banner when under 2h remain - optional download URL. */
export function ExpiryWarningBanner({ expiresAt, downloadUrl, downloadName }) {
  const [, setTick] = useState(0)
  useEffect(() => subscribe(() => setTick((n) => n + 1)), [])

  if (!isExpiringSoon(expiresAt) || isExpired(expiresAt)) return null

  const left = getTimeLeft(expiresAt)
  const label = left
    ? left.totalSeconds > 3600
      ? `${left.h}h ${left.m}m`
      : `${left.m}m ${left.s}s`
    : ''

  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
      <Clock size={16} className="shrink-0" aria-hidden="true" />
      <p className="flex-1 min-w-0">
        Images expire in <strong className="text-amber-100">{label}</strong>. Download now to keep a copy.
      </p>
      {downloadUrl && (
        /* Button, not <a download>: the file lives on Supabase, a different
           origin, where the download attribute is ignored and the browser
           navigates to the image instead of saving it. */
        <button
          type="button"
          onClick={() => downloadFile(downloadUrl, downloadName || 'acra-corrected.jpg').catch(() => {})}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-100 text-xs font-medium hover:bg-amber-500/30 transition-colors"
        >
          <Download size={13} aria-hidden="true" />
          Download now
        </button>
      )}
    </div>
  )
}
