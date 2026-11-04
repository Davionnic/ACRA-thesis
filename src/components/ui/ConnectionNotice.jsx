import React, { useEffect, useState } from 'react'

export function ConnectionNotice() {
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
  if (online || ['127.0.0.1', 'localhost'].includes(window.location.hostname)) return null
  return (
    <div role="status" className="relative z-50 px-4 py-3 bg-bg-elevated border-b border-border-default text-sm text-text-primary">
      You are offline. Prepared devices can process images in <a href="/device" className="underline">This device</a>. Cloud sign-in and cloud storage need a connection.
    </div>
  )
}
