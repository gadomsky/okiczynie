import { useCallback, useEffect, useState } from 'react'
import { fromQuery, toQuery } from '../lib/settings'
import type { Settings } from '../lib/simulate'

/** Ustawienia zsynchronizowane z adresem strony. */
export function useSettings() {
  const [settings, setSettings] = useState<Settings>(() => fromQuery(location.search))

  // Opóźnienie, bo przeglądarki ograniczają częstość zmian adresu.
  useEffect(() => {
    const timer = setTimeout(() => {
      history.replaceState(null, '', `?${toQuery(settings)}${location.hash}`)
    }, 200)
    return () => clearTimeout(timer)
  }, [settings])

  useEffect(() => {
    const read = () => setSettings(fromQuery(location.search))
    addEventListener('popstate', read)
    return () => removeEventListener('popstate', read)
  }, [])

  const change = useCallback(
    (changes: Partial<Settings>) => setSettings((previous) => ({ ...previous, ...changes })),
    [],
  )
  return [settings, change] as const
}
