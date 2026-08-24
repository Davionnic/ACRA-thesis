import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Camera } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'

/**
 * Webcam capture for laptops and desktops.
 *
 * Phones already get the real camera app through an input with
 * capture="environment", which produces a much better photo. A laptop ignores
 * that attribute, so here we ask the browser for the camera stream directly,
 * show it live, and grab a still frame off a canvas when the user clicks.
 *
 * The stream is a hardware resource: it MUST be stopped on close, or the webcam
 * light stays on after the dialog is gone.
 */
export function CameraCapture({ open, onClose, onCapture }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [error, setError] = useState(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setReady(false)
  }, [])

  useEffect(() => {
    if (!open) return undefined
    let cancelled = false

    ;(async () => {
      setError(null)
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('This browser cannot open a camera. Use "choose a photo" instead.')
        return
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play().catch(() => {})
        }
        setReady(true)
      } catch (err) {
        // Name the actual problem — "camera failed" tells nobody what to do.
        const map = {
          NotAllowedError: 'Camera permission was blocked. Allow it in your browser’s address bar, then try again.',
          NotFoundError: 'No camera found on this device.',
          NotReadableError: 'The camera is already in use by another app. Close it and try again.',
        }
        setError(map[err?.name] || `Could not start the camera (${err?.name || 'unknown error'}).`)
      }
    })()

    return () => {
      cancelled = true
      stop()
    }
  }, [open, stop])

  function handleClose() {
    stop()
    onClose()
  }

  async function take() {
    const video = videoRef.current
    if (!video || !ready) return
    setBusy(true)
    try {
      const w = video.videoWidth
      const h = video.videoHeight
      if (!w || !h) return
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      canvas.getContext('2d').drawImage(video, 0, 0, w, h)
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.92))
      if (!blob) {
        setError('Could not read a frame from the camera.')
        return
      }
      const file = new File([blob], `camera-${Date.now()}.jpg`, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      })
      stop()
      onCapture(file)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={handleClose} title="Take a photo">
      <div className="flex flex-col gap-4">
        {error ? (
          <p role="alert" className="text-sm text-orange-300">{error}</p>
        ) : (
          <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
            <video
              ref={videoRef}
              className="w-full h-full object-contain"
              playsInline
              muted
              autoPlay
            />
            {!ready && (
              <p className="absolute inset-0 flex items-center justify-center text-sm text-white/70">
                Starting camera…
              </p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={handleClose}>
            {error ? 'Close' : 'Cancel'}
          </Button>
          {!error && (
            <Button variant="primary" onClick={take} disabled={!ready || busy} loading={busy}>
              <Camera size={16} aria-hidden="true" />
              Capture
            </Button>
          )}
        </div>
      </div>
    </Modal>
  )
}
