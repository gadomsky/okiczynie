import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

const WIDTH = 264
const MARGIN = 12

/** Dymek z wyjaśnieniem pojęcia. Działa myszą, dotykiem i klawiaturą. */
export function Hint({ term, children }: { term: string; children: ReactNode }) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const [position, setPosition] = useState<{ left: number; top?: number; bottom?: number } | null>(null)
  const open = position !== null

  const show = () => {
    const box = button.current!.getBoundingClientRect()
    const center = box.left + box.width / 2 - WIDTH / 2
    const maxLeft = document.documentElement.clientWidth - WIDTH - MARGIN
    const left = Math.max(MARGIN, Math.min(center, maxLeft))
    setPosition(
      box.top > innerHeight / 2
        ? { left, bottom: innerHeight - box.top + 6 }
        : { left, top: box.bottom + 6 },
    )
  }

  useEffect(() => {
    if (!open) return
    const hide = () => setPosition(null)
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && hide()
    const onPointer = (event: PointerEvent) => {
      if (!button.current?.contains(event.target as Node)) hide()
    }
    addEventListener('keydown', onKey)
    addEventListener('pointerdown', onPointer)
    addEventListener('scroll', hide, true)
    return () => {
      removeEventListener('keydown', onKey)
      removeEventListener('pointerdown', onPointer)
      removeEventListener('scroll', hide, true)
    }
  }, [open])

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={`Co to znaczy: ${term}`}
        aria-describedby={open ? id : undefined}
        onClick={show}
        onFocus={show}
        onBlur={() => setPosition(null)}
        onPointerEnter={(event) => event.pointerType === 'mouse' && show()}
        onPointerLeave={(event) => event.pointerType === 'mouse' && setPosition(null)}
        className="relative ml-1.5 inline-grid size-[18px] shrink-0 place-items-center rounded-full border border-control -translate-y-px align-middle text-[11px] leading-none font-semibold text-muted after:absolute after:-inset-2 hover:border-ink hover:text-ink"
      >
        ?
      </button>
      {position && (
        <span
          id={id}
          role="tooltip"
          style={{ ...position, width: WIDTH }}
          className="pointer-events-none fixed z-50 rounded-lg bg-ink px-3.5 py-3 text-left font-sans text-sm leading-snug font-normal tracking-normal text-page"
        >
          {children}
        </span>
      )}
    </>
  )
}
