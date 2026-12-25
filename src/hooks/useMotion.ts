import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

const query = '(prefers-reduced-motion: reduce)'

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const media = matchMedia(query)
      media.addEventListener('change', notify)
      return () => media.removeEventListener('change', notify)
    },
    () => matchMedia(query).matches,
  )
}

/** Płynnie przechodzi od pokazywanej wartości do nowej. */
export function useAnimatedNumber(target: number, duration = 350): number {
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(target)
  const current = useRef(target)

  useEffect(() => {
    const from = current.current
    if (from === target) return
    const update = (value: number) => {
      current.current = value
      setShown(value)
    }
    let started: number | null = null
    let frame = requestAnimationFrame(function tick(now) {
      started ??= now
      const t = reduced ? 1 : Math.min((now - started) / duration, 1)
      update(t === 1 ? target : from + (target - from) * (1 - (1 - t) ** 3))
      if (t < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [target, duration, reduced])

  return shown
}
