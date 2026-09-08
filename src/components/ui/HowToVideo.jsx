import React, { useEffect, useRef, useState } from 'react'
import { PlayCircle, X } from 'lucide-react'

const SRC = '/media/acra-how-to.mp4'
const POSTER = '/media/acra-how-to-poster.jpg'

// The "I have no idea what this does" escape hatch, for someone who has just
// landed on the dashboard for the first time.
//
// The video is served from /public rather than YouTube on purpose: no third
// party gets to watch who is watching, and the Content-Security-Policy in
// vercel.json stays as tight as it is (an embed would need frame-src opened up
// to Google).
export function HowToVideoCard() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="group w-full text-left rounded-xl border border-border-default bg-bg-surface/60 p-4
                   flex items-center gap-4 transition-colors hover:border-primary/60
                   focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="relative shrink-0 w-28 h-16 rounded-lg overflow-hidden border border-border-subtle">
          <img
            src={POSTER}
            alt=""
            className="w-full h-full object-cover"
            loading="lazy"
            aria-hidden="true"
          />
          <span className="absolute inset-0 flex items-center justify-center bg-black/35">
            <PlayCircle size={26} className="text-white drop-shadow" aria-hidden="true" />
          </span>
        </span>
        <span className="min-w-0">
          <span className="block font-heading font-semibold text-sm text-text-primary">
            New here? Watch the 27-second walkthrough
          </span>
          <span className="block text-xs text-text-muted mt-1">
            What ACRA fixes, how Single and Bulk differ, and where your images go.
          </span>
        </span>
      </button>

      {open && <Player onClose={() => setOpen(false)} />}
    </>
  )
}

function Player({ onClose }) {
  const closeRef = useRef(null)
  const videoRef = useRef(null)

  useEffect(() => {
    closeRef.current?.focus()
    function onKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How to use ACRA"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="w-full max-w-4xl">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-heading font-semibold text-white text-sm">How to use ACRA</h2>
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label="Close video"
            className="text-white/70 hover:text-white p-1 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X size={18} />
          </button>
        </div>
        {/* `controls` so it can be paused and scrubbed; no autoplay-with-sound,
            which browsers block anyway. The video has no narration, so there is
            nothing to miss with the sound off. */}
        <video
          ref={videoRef}
          src={SRC}
          poster={POSTER}
          controls
          autoPlay
          muted
          playsInline
          className="w-full rounded-xl border border-white/15 bg-black"
        >
          Your browser cannot play this video.
        </video>
      </div>
    </div>
  )
}

export default HowToVideoCard
