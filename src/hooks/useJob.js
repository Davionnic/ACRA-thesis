import { useState, useEffect } from 'react'
import { getJob } from '../lib/api'

function isExpired(expiresAt) {
  return Boolean(expiresAt) && new Date(expiresAt) < Date.now()
}

export function useJob(jobId) {
  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(Boolean(jobId))
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState(null)
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    if (!jobId) return undefined
    let cancelled = false
    const controller = new AbortController()
    setLoading(true)
    setNotFound(false)
    setError(null)
    setJob(null)

    getJob(jobId, { signal: controller.signal })
      .then((data) => {
        if (cancelled) return
        setJob(data)
        setExpired(isExpired(data.expires_at))
      })
      .catch((err) => {
        if (cancelled || err.code === 'ERR_CANCELED' || err.name === 'CanceledError') return
        if (err.response?.status === 404) setNotFound(true)
        else setError(err)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [jobId])

  useEffect(() => {
    if (!job?.expires_at || expired) return undefined
    const id = setInterval(() => {
      if (isExpired(job.expires_at)) setExpired(true)
    }, 5000)
    return () => clearInterval(id)
  }, [job, expired])

  return { job, loading, notFound, error, expired }
}
