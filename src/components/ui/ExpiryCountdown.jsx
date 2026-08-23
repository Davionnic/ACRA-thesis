import React, { useState, useEffect } from 'react'
import { Clock } from 'lucide-react'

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

function getTimeLeft(expiresAt) {
  const diff = new Date(expiresAt) - Date.now()
  if (diff <= 0) return null
  const totalSeconds = Math.floor(diff / 1000)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return { h, m, s, totalSeconds }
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

  if (totalSeconds > 3600) {
    text = `Expires in ${h}h ${m}m`
    colorClass = 'text-text-muted'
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
