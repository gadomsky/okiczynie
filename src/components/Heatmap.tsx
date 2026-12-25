import { useRef, useState, type KeyboardEvent } from 'react'
import { formatMoney, formatPercent, formatSignedPercent, formatYears } from '../lib/format'
import { HEAT_RETURN_STEP, HEAT_YEARS, RETURN_RANGE, TIE_THRESHOLD } from '../config/app'
import type { HeatCell, Settings } from '../lib/simulate'
import { Section } from './Section'

export const HEAT_RETURNS = Array.from(
  { length: Math.floor((RETURN_RANGE.max - RETURN_RANGE.min) / HEAT_RETURN_STEP) + 1 },
  (_, i) => RETURN_RANGE.max - HEAT_RETURN_STEP * i,
)
const COLUMNS = { gridTemplateColumns: `2.6rem repeat(${HEAT_YEARS.length}, minmax(0, 1fr))` }

/** Przy tej różnicy kolor jest najmocniejszy. */
const FULL_COLOR_AT = 0.2
/** Domieszka koloru, przy której cyfry w komórce są nadal czytelne. */
const MAX_MIX = 72

function cellColor(relative: number): string {
  const mix = Math.min(Math.abs(relative) / FULL_COLOR_AT, 1) * MAX_MIX
  return `color-mix(in oklab, var(--c-${relative > 0 ? 'oki' : 'regular'}) ${mix.toFixed(1)}%, var(--c-neutral))`
}

function describe({ returnPct, years, difference, relativeDifference }: HeatCell): string {
  const place = `Zwrot ${formatPercent(returnPct)}, ${formatYears(years)}`
  if (Math.abs(difference) < 0.5) return `${place}: remis`
  const winner = difference > 0 ? 'OKI' : 'zwykłe konto'
  const tie = Math.abs(relativeDifference) < TIE_THRESHOLD ? ' (praktycznie remis)' : ''
  return `${place}: ${winner} daje o ${formatMoney(Math.abs(difference))} więcej${tie}`
}

const nearest = (list: readonly number[], value: number) =>
  list.reduce((best, item, i) => (Math.abs(item - value) < Math.abs(list[best] - value) ? i : best), 0)

interface Props {
  cells: HeatCell[][]
  settings: Settings
  onPick: (changes: Partial<Settings>) => void
}

export function Heatmap({ cells, settings, onPick }: Props) {
  const grid = useRef<HTMLDivElement>(null)
  const [pointed, setPointed] = useState<[number, number] | null>(null)
  const [focus, setFocus] = useState<[number, number] | null>(null)
  const current: [number, number] = [
    nearest(HEAT_RETURNS, settings.returnPct),
    nearest(HEAT_YEARS, settings.years),
  ]
  const [tabRow, tabColumn] = focus ?? current
  const [row, column] = pointed ?? focus ?? current

  const onKeyDown = (event: KeyboardEvent) => {
    const move = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    }[event.key]
    if (!move) return
    event.preventDefault()
    const r = Math.min(HEAT_RETURNS.length - 1, Math.max(0, tabRow + move[0]))
    const c = Math.min(HEAT_YEARS.length - 1, Math.max(0, tabColumn + move[1]))
    grid.current?.querySelector<HTMLElement>(`[data-cell="${r}-${c}"]`)?.focus()
  }

  return (
    <Section
      title="Kto wygrywa przy innym zwrocie i czasie"
      lead="Liczba to przewaga w procentach wyniku: plus dla OKI, minus dla zwykłego konta. Kliknij pole, żeby ustawić suwaki."
    >
      <p className="mb-3 min-h-[2lh] font-semibold sm:min-h-[1lh]">{describe(cells[row][column])}</p>
      <div
        ref={grid}
        role="grid"
        aria-label="Przewaga według zwrotu i liczby lat. Poruszaj się strzałkami."
        onKeyDown={onKeyDown}
        onPointerLeave={() => setPointed(null)}
        onBlur={() => setFocus(null)}
        className="space-y-0.5"
      >
        {cells.map((line, r) => (
          <div role="row" key={HEAT_RETURNS[r]} style={COLUMNS} className="grid gap-0.5">
            <span role="rowheader" className="self-center pr-2 text-right text-xs text-muted sm:text-sm">
              {formatPercent(HEAT_RETURNS[r])}
            </span>
            {line.map((cell, c) => (
              <span role="gridcell" key={cell.years}>
                <button
                  type="button"
                  data-cell={`${r}-${c}`}
                  tabIndex={r === tabRow && c === tabColumn ? 0 : -1}
                  aria-label={describe(cell)}
                  onFocus={() => setFocus([r, c])}
                  onPointerEnter={(event) => event.pointerType === 'mouse' && setPointed([r, c])}
                  onClick={() => onPick({ returnPct: cell.returnPct, years: cell.years })}
                  style={{ background: cellColor(cell.relativeDifference) }}
                  className={`relative block h-7 w-full rounded-[3px] text-[11px] font-medium transition-colors duration-300 hover:z-10 hover:outline-2 hover:outline-ink focus-visible:z-10 sm:text-[13px] ${
                    r === current[0] && c === current[1] ? 'z-10 font-bold ring-2 ring-ink ring-inset' : ''
                  }`}
                >
                  {formatSignedPercent(cell.relativeDifference * 100).slice(0, -1)}
                </button>
              </span>
            ))}
          </div>
        ))}
        <div role="row" style={COLUMNS} className="grid gap-0.5 pt-1 text-xs text-muted sm:text-sm">
          <span role="columnheader" className="pr-2 text-right">Lata</span>
          {HEAT_YEARS.map((years) => (
            <span role="columnheader" key={years} className="text-center">
              {years}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
        <span>Zwykłe konto</span>
        <span
          aria-hidden="true"
          className="h-3 w-36 rounded-[3px]"
          style={{ background: `linear-gradient(to right, ${cellColor(-1)}, var(--c-neutral), ${cellColor(1)})` }}
        />
        <span>OKI</span>
        <span className="basis-full sm:ml-auto sm:basis-auto">Ramka: pole najbliżej Twoich ustawień</span>
      </div>
    </Section>
  )
}
