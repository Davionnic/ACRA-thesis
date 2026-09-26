import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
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
// A one-line link, not a card.
//
// It used to be a panel with a poster thumbnail sitting in its own column
// beside the upload box. A respondent said the homepage felt overwhelming with
// "the upload area, instructions, and video all competing for attention at
// once", and asked for a clickable link instead. The video never auto-played --
// it was always click-to-open -- but a 112x64 thumbnail in its own column reads
// as an embed and takes the space of one.
//
// The player below is unchanged: same file, same modal.
export function HowToVideoLink({ className = '' }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 text-xs text-text-muted
                    hover:text-text-primary transition-colors rounded
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}
      >
        <PlayCircle size={14} aria-hidden="true" />
        <span className="underline underline-offset-2">Watch the 90-second walkthrough</span>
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

  // Rendered into document.body with a portal, NOT where the card sits.
  //
  // A dashboard card was drawing on top of this dialog even though it is
  // z-50 and the card is not. z-index is only compared within a STACKING
  // CONTEXT, and any ancestor with transform, filter, opacity or backdrop-blur
  // starts a new one -- DashboardPage has an `opacity-60` wrapper while a job
  // is processing, and the cards carry backdrop blur. Inside such a parent,
  // z-50 only outranks that parent's own children; the whole subtree still
  // sits wherever the parent sits. Raising the number would not have helped.
  //
  // A portal moves the DOM node out to <body>, so the dialog has no ancestor
  // left to be trapped by and z-50 means what it looks like it means.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How to use ACRA"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      {/* One solid panel holding the title, the close button and the video.
          They used to be loose children of the backdrop, so the title floated
          on top of whatever dashboard card happened to be behind it and read
          as part of the page rather than part of the dialog. */}
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden
                      rounded-xl border border-white/15 bg-bg-surface
                      shadow-[0_25px_80px_-12px_rgba(0,0,0,0.9)] ring-1 ring-black/40">
        <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-border-subtle shrink-0">
          <h2 className="font-heading font-semibold text-text-primary text-sm">How to use ACRA</h2>
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label="Close video"
            className="text-text-muted hover:text-text-primary p-1 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X size={18} />
          </button>
        </div>
        {/* The video is narrated now, so autoplay is gone. A browser will only
            autoplay a muted video, and muting a walkthrough that talks you
            through it is worse than asking for one click.

            max-h plus object-contain keeps a 16:9 video inside a short laptop
            window. Without it the element takes its full aspect height, the
            panel grows past the viewport, and the controls bar ends up below
            the bottom of the screen with no way to reach it. */}
        <video
          ref={videoRef}
          src={SRC}
          poster={POSTER}
          controls
          controlsList="nodownload"
          playsInline
          preload="metadata"
          className="w-full min-h-0 max-h-[78dvh] object-contain bg-black"
        >
          Your browser cannot play this video.
        </video>
      </div>
    </div>,
    document.body
  )
}

export default HowToVideoLink
