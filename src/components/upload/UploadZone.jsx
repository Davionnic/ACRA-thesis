import React, { useRef, useState, useCallback, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { UploadCloud, X, FileImage, Camera, Loader2, ImageOff } from 'lucide-react'
import { prepareImage } from '../../lib/prepareImage'
import { isAllowedImage, ACCEPT_ATTR, ACCEPTED_LABEL } from '../../lib/fileTypes'
import { CameraCapture } from './CameraCapture'

const MAX_SIZE = 10 * 1024 * 1024

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function validate(file) {
  if (!isAllowedImage(file)) return `Unsupported file type. Use ${ACCEPTED_LABEL}.`
  if (file.size > MAX_SIZE) return 'File size must be under 10MB'
  return null
}

export function UploadZone({ file, onFile, disabled = false, grow = false }) {
  const inputRef = useRef(null)
  const cameraRef = useRef(null)
  const previewRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState(null)
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [touch, setTouch] = useState(false)
  const [webcamOpen, setWebcamOpen] = useState(false)
  // A browser can hold a HEIC file but not decode it -- Chrome and Firefox on
  // desktop have no HEIC decoder, so <img> fires onError and the card shows the
  // broken-image glyph plus the alt text. The file is still perfectly good; only
  // the on-screen preview is missing, so say that instead of looking broken.
  const [previewBroken, setPreviewBroken] = useState(false)

  // A phone or tablet reports a "coarse" pointer - a finger, not a mouse. Only
  // those devices get the camera button: on a laptop the capture attribute is
  // ignored and the button would just reopen the file picker, which is a lie.
  // Read it after mount and keep it in sync, so a tablet docked to a keyboard
  // (or desktop responsive mode) updates instead of being wrong until reload.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(pointer: coarse)')
    const sync = () => setTouch(mq.matches)
    sync()
    mq.addEventListener?.('change', sync)
    return () => mq.removeEventListener?.('change', sync)
  }, [])

  const revokePreview = useCallback(() => {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current)
      previewRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!file) {
      revokePreview()
      setPreview(null)
    }
  }, [file, revokePreview])

  useEffect(() => () => revokePreview(), [revokePreview])

  useEffect(() => { setPreviewBroken(false) }, [preview])

  const accept = useCallback(async (raw) => {
    setError(null)
    setBusy(true)
    try {
      // Shrink first, then validate. A camera photo is routinely bigger than
      // the 10MB limit; checking the raw file would reject a photo we can
      // perfectly well handle.
      const f = await prepareImage(raw)
      const err = validate(f)
      if (err) {
        setError(err)
        return
      }
      revokePreview()
      const url = URL.createObjectURL(f)
      previewRef.current = url
      setPreview(url)
      onFile(f)
    } finally {
      setBusy(false)
    }
  }, [onFile, revokePreview])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    if (disabled) return
    const f = e.dataTransfer.files[0]
    if (f) accept(f)
  }, [accept, disabled])

  const handleChange = useCallback((e) => {
    const f = e.target.files[0]
    // Clear the input straight away, so picking the SAME photo twice in a row
    // still fires a change event.
    e.target.value = ''
    if (f) accept(f)
  }, [accept])

  const handleClear = useCallback(() => {
    revokePreview()
    setPreview(null)
    setError(null)
    onFile(null)
    if (inputRef.current) inputRef.current.value = ''
    if (cameraRef.current) cameraRef.current.value = ''
  }, [onFile, revokePreview])

  if (file && preview) {
    return (
      <div className={['animate-fade-in border border-border-default rounded-lg overflow-hidden bg-bg-elevated', grow ? 'flex flex-col flex-1' : ''].join(' ')}>
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border-default shrink-0">
          <FileImage size={18} className="text-primary shrink-0" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-text-primary truncate">{file.name}</p>
            <p className="text-xs text-text-muted">{formatBytes(file.size)}</p>
          </div>
          {!disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="text-text-muted hover:text-text-primary transition-colors -mr-2 p-3 min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Remove selected file"
            >
              <X size={18} />
            </button>
          )}
        </div>
        <div className={['relative', grow ? 'flex-1' : ''].join(' ')}>
          {previewBroken ? (
            <div
              className={[
                'w-full flex flex-col items-center justify-center gap-2 bg-bg-base px-6 text-center',
                grow ? 'absolute inset-0 h-full' : 'h-40',
              ].join(' ')}
            >
              <ImageOff size={28} className="text-text-muted" aria-hidden="true" />
              <p className="text-sm font-medium text-text-primary">Preview not available</p>
              <p className="text-xs text-text-muted max-w-xs">
                Your browser cannot display this format, but the file uploaded fine and
                will be processed normally.
              </p>
            </div>
          ) : (
            <img
              src={preview}
              alt="Preview of selected file"
              onError={() => setPreviewBroken(true)}
              className={['w-full object-contain bg-bg-base', grow ? 'absolute inset-0 h-full' : 'max-h-64'].join(' ')}
            />
          )}
        </div>
      </div>
    )
  }

  return (
    <div className={grow ? 'flex flex-col flex-1' : ''}>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Upload zone: drag and drop or click to select a JPEG or PNG image"
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            // Space on a real <button> does not scroll; on a div with
            // role="button" it still does unless we stop it.
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        className={[
          // While a file hovers over the zone it grows a touch -- the UI
          // hints in the direction of the gesture, toward the drop.
          'relative flex items-center justify-center gap-4 border-2 border-dashed rounded-lg px-5 cursor-pointer transition-all duration-200',
          grow ? 'flex-1 min-h-[132px] max-h-[260px]' : 'py-6',
          dragging
            ? 'border-primary bg-primary/5 scale-[1.01]'
            : 'border-border-default hover:border-primary/50 hover:bg-bg-elevated',
          disabled ? 'opacity-50 cursor-not-allowed' : '',
        ].join(' ')}
      >
        {dragging && (
          <div className="absolute inset-0 rounded-lg border-2 border-primary animate-pulse-ring pointer-events-none" aria-hidden="true" />
        )}
        <div className={'shrink-0 ' + (dragging || busy ? '' : 'animate-float')}>
          {busy ? (
            <Loader2 size={26} className="text-primary animate-spin" aria-hidden="true" />
          ) : (
            <UploadCloud
              size={26}
              className={dragging ? 'text-primary' : 'text-text-muted'}
              aria-hidden="true"
            />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-text-primary">
            {busy
              ? 'Preparing photo…'
              : touch ? 'Tap to choose a photo' : 'Drag & drop or click to select'}
          </p>
          <p className="text-[11px] text-text-muted mt-0.5">
            JPEG, PNG, WebP, HEIC and more - max 10MB
          </p>
        </div>
      </div>

      {/* A phone gets its real camera app through the capture input below -
          better photo, no permission dialog. A laptop ignores that attribute,
          so it gets a live webcam preview instead. */}
      <button
        type="button"
        onClick={() => {
          if (disabled || busy) return
          if (touch) cameraRef.current?.click()
          else setWebcamOpen(true)
        }}
        disabled={disabled || busy}
        className={[
          'pressable mt-3 w-full min-h-[48px] flex items-center justify-center gap-2 rounded-lg',
          'border border-border-default bg-bg-elevated text-sm font-medium text-text-primary',
          'hover:border-primary/50 active:bg-primary/10',
          disabled || busy ? 'opacity-50 cursor-not-allowed' : '',
        ].join(' ')}
      >
        <Camera size={18} aria-hidden="true" />
        Take a photo
      </button>

      <CameraCapture
        open={webcamOpen}
        onClose={() => setWebcamOpen(false)}
        onCapture={accept}
      />

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        className="sr-only"
        onChange={handleChange}
        disabled={disabled}
        aria-hidden="true"
        tabIndex={-1}
      />
      {/* Separate input for the camera. `capture="environment"` asks the phone
          for the rear camera; on a laptop the attribute is ignored, which is
          why this button is only rendered for touch devices. */}
      <input
        ref={cameraRef}
        type="file"
        accept={ACCEPT_ATTR}
        capture="environment"
        className="sr-only"
        onChange={handleChange}
        disabled={disabled}
        aria-hidden="true"
        tabIndex={-1}
      />
      {error && (
        <p role="alert" className="text-xs text-orange-300 mt-2">
          {error}
        </p>
      )}

      {/* Upload-time notice. Consent to the policy is taken once at sign-up;
          repeating a blocking checkbox on every upload trains people to tick
          without reading. What is useful here is the reminder of what actually
          happens to the file, right where they hand it over. */}
      <p className="text-[11px] leading-relaxed text-text-disabled mt-2 text-center">
        Sent to our server to process, deleted automatically after 24 hours.{' '}
        <Link
          to="/privacy"
          className="text-link underline underline-offset-2 hover:opacity-80 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Privacy Policy
        </Link>
      </p>
    </div>
  )
}
