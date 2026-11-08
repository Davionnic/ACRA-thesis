import React, { useRef, useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, Layers, Clock, FlaskConical, Sun, Moon } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useSeo } from '../../hooks/useSeo'
import { useTheme } from '../../hooks/useTheme'
import { SiteFooter } from './SiteFooter'
import { UserMenu } from './UserMenu'

// ── Ambient blobs + cursor glow ───────────────────────────────────────────
// Exported so the public pages (About, Privacy, Terms) sit on the same ambient
// background as the signed-in app instead of a flat colour.
export function AmbientBackground() {
  const cursorRef = useRef(null)

  useEffect(() => {
    const el = cursorRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce), (hover: none), (pointer: coarse)').matches) return

    let tx = window.innerWidth  / 2
    let ty = window.innerHeight / 2
    let cx = tx
    let cy = ty
    let raf = null

    function tick() {
      cx += (tx - cx) * 0.05
      cy += (ty - cy) * 0.05
      const isLight = document.documentElement.classList.contains('light')
      const color = isLight ? 'rgba(6,148,185,0.18)' : 'rgba(6,148,185,0.08)'
      el.style.background =
        `radial-gradient(650px circle at ${cx}px ${cy}px, ${color}, transparent 80%)`
      raf = requestAnimationFrame(tick)
    }

    function onMove(e) { tx = e.clientX; ty = e.clientY }

    window.addEventListener('mousemove', onMove, { passive: true })
    raf = requestAnimationFrame(tick)
    return () => { window.removeEventListener('mousemove', onMove); cancelAnimationFrame(raf) }
  }, [])

  return (
    <>
      {/* Blob 1 - cyan / teal (brand primary), top-left */}
      <div
        className="blob-1"
        aria-hidden="true"
        style={{
          position: 'fixed', top: '-180px', left: '-120px',
          width: '700px', height: '700px', borderRadius: '50%',
          background: 'rgba(6,148,185,1)',
          filter: 'blur(80px)', opacity: 0.22, zIndex: 0, pointerEvents: 'none',
        }}
      />
      {/* Blob 2 - orange / coral (brand orange dot), bottom-right */}
      <div
        className="blob-2"
        aria-hidden="true"
        style={{
          position: 'fixed', bottom: '-160px', right: '-100px',
          width: '650px', height: '650px', borderRadius: '50%',
          background: 'rgba(249,115,22,1)',
          filter: 'blur(80px)', opacity: 0.18, zIndex: 0, pointerEvents: 'none',
        }}
      />
      {/* Blob 3 - violet / indigo, center-left wandering */}
      <div
        className="blob-3"
        aria-hidden="true"
        style={{
          position: 'fixed', top: '25%', left: '20%',
          width: '560px', height: '560px', borderRadius: '50%',
          background: 'rgba(139,92,246,1)',
          filter: 'blur(90px)', opacity: 0.18, zIndex: 0, pointerEvents: 'none',
        }}
      />
      {/* Cursor glow overlay - lerp-delayed */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        style={{
          position: 'fixed', inset: 0,
          zIndex: 0, pointerEvents: 'none', background: 'transparent',
        }}
      />
    </>
  )
}

const mainNavItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', short: 'Home'    },
  { to: '/bulk',      icon: Layers,          label: 'Bulk',      short: 'Bulk'    },
  { to: '/history',   icon: Clock,           label: 'Storage',   short: 'Storage' },
]

const toolNavItems = [
  { to: '/demo', icon: FlaskConical,  label: 'Inside ACRA',  short: 'Inside' },
]

// ── Icon rail item - icon only, tooltip via title + aria-label ────────────
function RailItem({ to, icon: Icon, label }) {
  return (
    <NavLink
      to={to}
      title={label}
      aria-label={label}
      style={({ isActive }) => isActive ? {
        background: 'linear-gradient(135deg, rgba(6,148,185,0.15) 0%, rgba(6,148,185,0.05) 100%)',
      } : {}}
      className={({ isActive }) =>
        [
          // pressable pressable-icon: instant scale on pointer-down, settles
          // back on the spring curve (see index.css).
          'pressable pressable-icon relative flex items-center justify-center w-10 h-10 rounded-lg',
          isActive
            ? 'text-link'
            : 'text-text-muted hover:text-text-secondary hover:bg-bg-elevated',
        ].join(' ')
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full bg-primary"
              aria-hidden="true"
            />
          )}
          <span className={[
            'flex items-center justify-center w-7 h-7 rounded-md shrink-0 transition-colors duration-150',
            isActive ? 'bg-primary/15' : '',
          ].join(' ')}>
            <Icon size={16} aria-hidden="true" />
          </span>
        </>
      )}
    </NavLink>
  )
}

// ── Bottom tab item (mobile) ──────────────────────────────────────────────
function TabItem({ to, icon: Icon, short }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        [
          'pressable pressable-icon flex flex-col items-center gap-0.5 px-1 py-1.5 rounded-lg min-w-0 flex-1',
          isActive ? 'text-link' : 'text-text-muted active:text-text-primary',
        ].join(' ')
      }
    >
      {({ isActive }) => (
        <div className="flex flex-col items-center gap-0.5 relative pt-1">
          {isActive && (
            <span className="absolute -top-0.5 w-1 h-1 rounded-full bg-primary" aria-hidden="true" />
          )}
          <Icon size={20} aria-hidden="true" />
          {/* tiny text gets slightly positive tracking for legibility */}
          <span className="text-[10px] font-medium leading-none tracking-tiny hidden xs:block truncate max-w-full px-0.5">{short}</span>
        </div>
      )}
    </NavLink>
  )
}

export function AppShell({ children, fullBleed = false }) {
  const { session } = useAuth()   // sign-out moved into UserMenu
  const { theme, toggle }   = useTheme()
  const mainRef             = useRef(null)
  const location            = useLocation()
  useSeo({title: 'ACRA | Color Accessibility', path: location.pathname, noindex: true, bare: true})

  const userEmail   = session?.user?.email ?? ''
  const userInitial = userEmail[0]?.toUpperCase() ?? 'A'

  useEffect(() => {
    document.title = 'ACRA | Color Accessibility'
    mainRef.current?.querySelector('h1')?.focus()
  }, [location.pathname])

  const allNavItems = [...mainNavItems, ...toolNavItems]

  return (
      <div className="flex flex-col h-full overflow-hidden bg-bg-base">

      {/* ── Background layer (blobs + cursor glow) ─────────────────────── */}
      <AmbientBackground />

      {/* ── UI content layer (above background) ────────────────────────── */}
      <div className="relative flex flex-col flex-1 min-h-0 overflow-hidden" style={{ zIndex: 1 }}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-primary focus:text-white focus:px-4 focus:py-2 focus:rounded-lg"
      >
        Skip to main content
      </a>

      {/* ── Top bar (md+) ──────────────────────────────────────────────── */}
      {/* Translucent chrome: the ambient background shows through a blurred
          material layer instead of an opaque strip (materials & depth). */}
      <header
        className="material-chrome relative z-40 hidden md:flex items-center justify-between h-11 px-4 shrink-0 border-b"
        style={{ borderColor: 'rgb(var(--border-default) / 0.5)' }}
      >
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-0.5 shrink-0" aria-hidden="true">
            <span className="w-2 h-2 rounded-full" style={{ background: 'rgba(249,115,22,0.9)' }} />
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: 'rgba(6,148,185,1)' }} />
            <span className="w-2 h-2 rounded-full" style={{ background: 'rgba(245,158,11,0.9)' }} />
          </div>
          <span className="brand-logotype text-sm text-text-primary">ACRA</span>
          <span
            className="hidden lg:inline text-[10px] text-text-muted ml-0.5 border-l pl-2"
            style={{ borderColor: 'rgba(255,255,255,0.15)' }}
          >
            Color Accessibility Tool
          </span>
        </div>

        {/* User controls */}
        <div
          className="flex items-center gap-2 px-2.5 py-1 rounded-lg"
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.07)',
          }}
        >
          <UserMenu email={userEmail} initial={userInitial} />
          <div
            className="flex items-center gap-0.5 ml-0.5 pl-2 border-l"
            style={{ borderColor: 'rgba(255,255,255,0.1)' }}
          >
            <button
              onClick={toggle}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="pressable pressable-icon p-1 rounded-md text-text-disabled hover:text-text-primary hover:bg-bg-elevated"
            >
              {theme === 'dark'
                ? <Sun  size={13} aria-hidden="true" />
                : <Moon size={13} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      {/* ── Row: icon rail + content ────────────────────────────────────── */}
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* Icon rail (md+). Structural region, so it gets a HEAVIER material
            than the interactive chrome -- material weight encodes hierarchy. */}
        <nav
          className="material-chrome hidden md:flex flex-col items-center w-12 shrink-0 border-r pt-3 pb-4 gap-1"
          style={{
            '--chrome-alpha': 0.88,
            borderRightColor: 'rgb(var(--border-default) / 0.5)',
          }}
          aria-label="Main navigation"
        >
          {mainNavItems.map((item) => (
            <RailItem key={item.to} {...item} />
          ))}

          <div
            className="w-5 h-px my-1 shrink-0"
            style={{ background: 'rgba(255,255,255,0.07)' }}
            aria-hidden="true"
          />

          {toolNavItems.map((item) => (
            <RailItem key={item.to} {...item} />
          ))}
        </nav>

        {/* Content column. `relative` anchors the floating mobile tab bar. */}
        <div className="relative flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">

          {/* Mobile top bar */}
          <header
            className="material-chrome relative z-40 md:hidden flex items-center justify-between px-4 h-12 shrink-0 border-b"
            style={{
              borderColor: 'rgb(var(--border-default) / 0.5)',
              paddingTop: 'env(safe-area-inset-top, 0px)',
            }}
          >
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'rgba(249,115,22,0.9)' }} />
                <span className="w-2 h-2 rounded-full"     style={{ background: 'rgba(6,148,185,1)' }} />
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'rgba(245,158,11,0.9)' }} />
              </div>
              <span className="brand-logotype text-sm text-text-primary">ACRA</span>
            </div>
            <div className="flex items-center gap-0.5">
              <button
                onClick={toggle}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                className="pressable pressable-icon p-2 rounded-lg text-text-muted hover:text-text-primary"
              >
                {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
              </button>
              <UserMenu email={userEmail} initial={userInitial} compact />
            </div>
          </header>

          {/* Scrollable page content. On mobile it runs UNDER the floating
              tab bar, so mobile-clear-tabbar reserves the bar's height. */}
          <main
            id="main-content"
            ref={mainRef}
            className={`mobile-clear-tabbar flex-1 min-h-0 overflow-y-auto flex flex-col ${fullBleed ? '' : 'p-4 md:p-8'}`}
            tabIndex={-1}
            style={{ outline: 'none' }}
          >
            {/* flex-1 on the content pushes the footer to the bottom when a page
                is short. Without it the footer sits directly under the content
                and floats in the middle of an empty screen. */}
            <div className={fullBleed ? 'shrink-0 md:shrink md:flex-1 md:min-h-0 md:flex md:flex-col' : 'flex-1'}>{children}</div>
            <SiteFooter className={fullBleed ? '!mt-0 p-5' : ''} />
          </main>

          {/* ── Mobile bottom tab bar ──────────────────────────────────────
              A floating translucent layer with content scrolling underneath,
              the way iOS tab bars work -- not an opaque strip that consumes a
              fixed band of the screen. The hairline top edge is light
              catching the material. */}
          <nav
            className="material-chrome md:hidden absolute inset-x-0 bottom-0 z-20 flex items-stretch border-t px-1 pt-1"
            aria-label="Main navigation"
            style={{
              borderColor: 'rgb(var(--border-default) / 0.5)',
              paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 6px)',
            }}
          >
            {allNavItems.map((item) => (
              <TabItem key={item.to} {...item} />
            ))}
          </nav>
        </div>
      </div>
      </div>{/* end UI content layer */}
    </div>
  )
}
