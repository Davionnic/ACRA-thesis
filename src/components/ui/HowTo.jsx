import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { HelpCircle, X, ArrowLeft, ArrowRight, Upload, Sliders, Play, Columns2, BarChart3 } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

const VIDEO_SRC = '/media/acra-how-to.mp4'
const VIDEO_POSTER = '/media/acra-how-to-poster.jpg'

// A click-through walkthrough, not a video.
//
// This replaced a 90-second narrated clip. A respondent asked for the tutorial
// to be steps you press Next through rather than a whole video: reading five
// short screens takes as long as you want it to, works with the sound off, and
// does not need a column of the homepage to advertise itself.
//
// The wording below uses the SAME labels the app shows -- "Deuteranomaly",
// "Re-encoded", "Quality Metrics" -- so a first-time user can match each step
// to something on screen. If those labels change, change them here too.
const STEPS = [
  {
    icon: Upload,
    clip: '/media/steps/step-1.mp4',
    title: 'Upload a picture',
    body: 'ACRA works on public visual material: posters, signs, maps and infographics. Photograph it straight on, well lit, with the whole thing in frame. Files go up to 10 MB.',
    note: 'A photo of people or scenery has nothing for ACRA to fix.',
  },
  {
    icon: Sliders,
    clip: '/media/steps/step-2.mp4',
    title: 'Say how you see colour',
    body: 'Pick Deuteranomaly if green is harder to see than normal, or Deuteranopia if you cannot see green at all. Deuteranomaly has a severity slider; drag it until the simulated view looks like what you see.',
    note: 'Not sure? Leave it as it is. The default suits most people.',
  },
  {
    icon: Play,
    clip: '/media/steps/step-3.mp4',
    title: 'Press Analyze Image',
    body: 'ACRA finds the text, symbols, objects and solid red or green blocks, then shifts only the colours that clash so they stay apart for you.',
    note: 'People in the picture are detected and left exactly as they were.',
  },
  {
    icon: Columns2,
    clip: '/media/steps/step-4.mp4',
    title: 'Compare the four panels',
    body: 'Top row is the original and the original as you would see it. Bottom row is the fixed version and the fixed version as you would see it. The slider underneath wipes between before and after.',
    note: 'The bottom-right panel is the one that matters: that is the result, through your eyes.',
  },
  {
    icon: BarChart3,
    clip: '/media/steps/step-5.mp4',
    title: 'Check the numbers and save',
    body: 'Quality Metrics reports how far apart the clashing colours ended up and how much of the original look was kept. Download saves the corrected image.',
    note: 'Results are deleted after 24 hours, so download anything you want to keep.',
  },
]

// Respondents reported not noticing the walkthrough at all, so a first-time
// user is now shown it instead of having to find the link.
//
// "First time" is recorded in TWO places on purpose:
//
//   user_metadata.onboarded_at  survives a new device or browser, but needs a
//                               round trip and can fail offline
//   localStorage                instant and works offline, but is per browser
//
// Either one saying "seen" is enough to stay closed. Showing a tutorial twice
// is a small annoyance; showing it to someone who dismissed it on their phone
// every time they open a laptop is a bigger one, and metadata is what stops
// that. Missing both just means they see it again, which is the safe failure.
const SEEN_PREFIX = 'acra.howto.seen.'

export function HowToLink({ className = '' }) {
  const { session, markOnboarded } = useAuth()
  const user = session?.user
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!user?.id) return
    if (user.user_metadata?.onboarded_at) return
    let seenHere = false
    // A private window, or blocked site data, makes this throw rather than
    // return null. Treat an unreadable store as "not seen" and show it.
    try { seenHere = localStorage.getItem(SEEN_PREFIX + user.id) === '1' } catch { /* show it */ }
    if (!seenHere) setOpen(true)
  }, [user?.id, user?.user_metadata?.onboarded_at])

  // Dismissing counts as seen however it happened: Got it, the X, Escape or a
  // click outside. Someone who closed it deliberately does not want it back.
  function close() {
    setOpen(false)
    if (!user?.id) return
    try { localStorage.setItem(SEEN_PREFIX + user.id, '1') } catch { /* metadata still covers it */ }
    if (!user.user_metadata?.onboarded_at) markOnboarded?.()
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 text-xs text-text-muted
                    hover:text-text-primary transition-colors rounded
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}
      >
        <HelpCircle size={14} aria-hidden="true" />
        <span className="underline underline-offset-2">How it works</span>
      </button>

      {open && <Walkthrough onClose={close} />}
    </>
  )
}

// Someone who has asked their system not to animate things should not be
// handed five looping clips. matchMedia reads that setting; when it is on the
// clip holds its first frame instead of playing.
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const onChange = (e) => setReduced(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

function StepClip({ src, title }) {
  const reduced = usePrefersReducedMotion()
  return (
    <video
      key={src}
      src={src}
      autoPlay={!reduced}
      loop={!reduced}
      muted
      playsInline
      preload="auto"
      aria-label={`Animation: ${title}`}
      className="w-full rounded-lg border border-border-subtle bg-black aspect-video"
    />
  )
}

function Walkthrough({ onClose }) {
  const [i, setI] = useState(0)
  const [showVideo, setShowVideo] = useState(false)
  const closeRef = useRef(null)
  const last = i === STEPS.length - 1
  const step = STEPS[i]
  const Icon = step.icon

  useEffect(() => {
    closeRef.current?.focus()
    function onKey(e) {
      if (e.key === 'Escape') onClose()
      // Arrow keys, because a stepper that only works with a mouse is a
      // worse tutorial than the video it replaced.
      if (e.key === 'ArrowRight') setI((n) => Math.min(n + 1, STEPS.length - 1))
      if (e.key === 'ArrowLeft') setI((n) => Math.max(n - 1, 0))
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose])

  // Portalled to <body>. `fixed inset-0` is only full-screen when no ancestor
  // has a transform, filter or backdrop-blur -- the dashboard cards have blur
  // and DashboardPage wraps results in `opacity-60` while a job runs, and any
  // of those starts a new stacking context that would trap this dialog inside
  // the card. Raising z-index would not fix it; leaving the subtree does.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How ACRA works"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden
                      rounded-xl border border-white/15 bg-bg-surface
                      shadow-[0_25px_80px_-12px_rgba(0,0,0,0.9)] ring-1 ring-black/40">

        <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-border-subtle shrink-0">
          <h2 className="font-heading font-semibold text-text-primary text-sm">
            {showVideo ? 'How to use ACRA' : `Step ${i + 1} of ${STEPS.length}`}
          </h2>
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label="Close"
            className="text-text-muted hover:text-text-primary p-1 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X size={18} />
          </button>
        </div>

        {showVideo ? (
          <video
            src={VIDEO_SRC}
            poster={VIDEO_POSTER}
            controls
            controlsList="nodownload"
            playsInline
            preload="metadata"
            className="w-full min-h-0 max-h-[78dvh] object-contain bg-black"
          >
            Your browser cannot play this video.
          </video>
        ) : (
          <>
            <div className="px-5 py-5 flex flex-col gap-4 overflow-y-auto min-h-0">
              {/* A three-second silent loop per step, rendered with Remotion
                  from the app's own colour tokens (see video/src/StepClips.jsx).
                  `key` forces a fresh <video> on every step, otherwise React
                  reuses the element and the new clip starts wherever the old
                  one had got to.

                  muted is not a preference -- a browser refuses to autoplay a
                  video with sound. These have no audio track at all. */}
              <StepClip src={step.clip} title={step.title} />
              <div className="flex items-center gap-2 text-link">
                <Icon size={18} aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-2">
                <h3 className="font-heading font-semibold text-base text-text-primary">{step.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{step.body}</p>
                <p className="text-xs text-text-muted leading-relaxed">{step.note}</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-border-subtle shrink-0">
              {/* Dots double as a jump: someone who wants step 4 should not
                  have to press Next three times. */}
              <div className="flex items-center gap-1.5">
                {STEPS.map((s, n) => (
                  <button
                    key={s.title}
                    onClick={() => setI(n)}
                    aria-label={`Go to step ${n + 1}: ${s.title}`}
                    aria-current={n === i ? 'step' : undefined}
                    className={`h-1.5 rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary
                                ${n === i ? 'w-5 bg-primary' : 'w-1.5 bg-border-default hover:bg-text-muted'}`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setI((n) => Math.max(n - 1, 0))}
                  disabled={i === 0}
                  className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-border-default
                             text-text-secondary hover:text-text-primary disabled:opacity-35 disabled:pointer-events-none
                             focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <ArrowLeft size={13} aria-hidden="true" /> Back
                </button>
                <button
                  onClick={() => (last ? onClose() : setI((n) => n + 1))}
                  className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-[rgb(var(--button-primary))] text-white
                             hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {last ? 'Got it' : <>Next <ArrowRight size={13} aria-hidden="true" /></>}
                </button>
              </div>
            </div>

            {/* The narrated clip is still here for anyone who prefers it. It is
                one line instead of a poster card, which is what the homepage
                complaint was about. */}
            <div className="px-5 pb-3 -mt-1 shrink-0">
              <button
                onClick={() => setShowVideo(true)}
                className="text-[11px] text-text-muted hover:text-text-primary underline underline-offset-2
                           focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
              >
                Prefer to watch? Play the 90-second video instead
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  )
}

export default HowToLink
