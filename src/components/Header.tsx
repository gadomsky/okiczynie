import { useEffect, useState } from 'react'
import { toQuery } from '../lib/settings'
import type { Settings } from '../lib/simulate'

const BUTTON =
  'inline-flex h-10 items-center justify-center rounded-lg border border-ink/20 text-[15px] font-medium hover:border-ink'

function ShareButton({ settings }: { settings: Settings }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(() => setState('idle'), 2500)
    return () => clearTimeout(timer)
  }, [state])

  const copy = async () => {
    const url = new URL(location.href)
    url.search = toQuery(settings)
    try {
      await navigator.clipboard.writeText(url.href)
      setState('copied')
    } catch {
      setState('failed')
    }
  }
  return (
    <button type="button" onClick={copy} className={`${BUTTON} px-3.5`}>
      <span aria-live="polite">
        {{ idle: 'Kopiuj link', copied: 'Skopiowano', failed: 'Skopiuj adres z paska' }[state]}
      </span>
    </button>
  )
}

function ThemeButton() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')
  const toggle = () => {
    const theme = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    setDark(!dark)
    try {
      localStorage.setItem('theme', theme)
    } catch {
      // Bez zapisu motyw działa do zamknięcia strony.
    }
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Włącz tryb jasny' : 'Włącz tryb ciemny'}
      className={`${BUTTON} w-10`}
    >
      <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
        <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M10 3a7 7 0 0 1 0 14z" fill="currentColor" />
      </svg>
    </button>
  )
}

export function Header({ settings }: { settings: Settings }) {
  return (
    <header className="flex items-center justify-between gap-3">
      <p className="flex items-center gap-2.5 font-display font-semibold">
        <svg viewBox="0 0 26 20" className="h-5 w-6.5" aria-hidden="true">
          <rect width="26" height="8" rx="4" fill="var(--c-oki)" />
          <rect y="12" width="17" height="8" rx="4" fill="var(--c-regular)" />
        </svg>
        Symulator OKI
      </p>
      <div className="flex shrink-0 gap-2">
        <ShareButton settings={settings} />
        <ThemeButton />
      </div>
    </header>
  )
}
