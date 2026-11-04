import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useProcessingMode } from '../../device/mode'

export function ConnectionNotice() {
  const mode = useProcessingMode()
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  if (mode !== 'device' && (online || ['127.0.0.1', 'localhost'].includes(window.location.hostname))) return null
  return (
    <div role="status" className="relative z-50 px-4 py-3 bg-bg-elevated border-b border-border-default text-sm text-text-primary">
      {mode === 'device' ? 'Processing on this device. Storage shows results saved in this browser.' : 'You are offline. Select this device in Account settings if you prepared offline use.'}{' '}
      <Link to="/account" className="underline underline-offset-4">Account settings</Link>
    </div>
  )
}
