import { useState, useEffect } from 'react'

const STORAGE_KEY = 'acra_theme'

function getInitial() {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

function applyTheme(theme) {
  const root = document.documentElement
  if (theme === 'light') {
    root.classList.add('light')
    root.classList.remove('dark')
  } else {
    root.classList.remove('light')
    root.classList.add('dark')
  }
  localStorage.setItem(STORAGE_KEY, theme)
}

export function useTheme() {
  const [theme, setTheme] = useState(getInitial)

  useEffect(() => { applyTheme(theme) }, [theme])

  function toggle() {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  }

  // setTheme is exposed for the account page, which offers dark/light as two
  // explicit buttons rather than one toggle you have to guess the state of.
  return { theme, toggle, setTheme }
}
