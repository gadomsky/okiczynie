import { useId, useState, type CSSProperties, type ReactNode } from 'react'
import { parseNumber } from '../lib/format'

interface NumberInputProps {
  id: string
  value: number
  unit: string
  format: (value: number) => string
  parse?: (text: string) => number | null
  clamp: (value: number) => number
  onChange: (value: number) => void
  allowNegative?: boolean
  disabled?: boolean
}

/** Pole, w którym można swobodnie pisać. Wartość spoza zakresu przycina się po wyjściu. */
function NumberInput({ id, value, unit, format, parse = parseNumber, clamp, onChange, allowNegative, disabled }: NumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <span className="flex shrink-0 items-baseline gap-1 rounded-md border border-line bg-page px-2 py-1 focus-within:border-ink has-disabled:opacity-40">
      <input
        id={id}
        type="text"
        inputMode={allowNegative ? 'text' : 'decimal'}
        autoComplete="off"
        disabled={disabled}
        value={draft ?? format(value)}
        size={Math.max(3, (draft ?? format(value)).length)}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          setDraft(event.target.value)
          const parsed = parse(event.target.value)
          if (parsed !== null) onChange(clamp(parsed))
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
        className="bg-transparent text-right text-base font-semibold outline-none"
      />
      <span className="text-sm text-muted">{unit}</span>
    </span>
  )
}

interface SliderFieldProps extends Omit<NumberInputProps, 'id'> {
  label: string
  hint?: ReactNode
  note?: ReactNode
  min: number
  max: number
  step: number
  /** Nierówna podziałka: suwak chodzi po indeksach tej listy. */
  stops?: readonly number[]
}

export function SliderField({ label, hint, note, min, max, step, stops, ...input }: SliderFieldProps) {
  const id = useId()
  const { value, disabled } = input
  const range = stops
    ? { min: 0, max: stops.length - 1, step: 1, value: nearestIndex(stops, value) }
    : { min, max, step, value }
  const share = (range.value - range.min) / (range.max - range.min)

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 text-[15px] leading-snug">
          <label htmlFor={id}>{label}</label>
          {hint}
        </span>
        <NumberInput id={id} {...input} />
      </div>
      <input
        type="range"
        className="range mt-1"
        aria-label={`${label}, suwak`}
        aria-valuetext={`${input.format(value)} ${input.unit}`}
        disabled={disabled}
        {...range}
        style={{ '--fill': `calc(11px + ${share} * (100% - 22px))` } as CSSProperties}
        onChange={(event) => {
          const next = Number(event.target.value)
          input.onChange(input.clamp(stops ? stops[next] : next))
        }}
      />
      {note && <p className="text-sm text-muted">{note}</p>}
    </div>
  )
}

function nearestIndex(stops: readonly number[], value: number): number {
  let best = 0
  stops.forEach((stop, i) => {
    if (Math.abs(stop - value) < Math.abs(stops[best] - value)) best = i
  })
  return best
}

interface ChoiceProps<T extends string> {
  legend: string
  hint?: ReactNode
  value: T
  options: { value: T; label: string; detail?: string }[]
  onChange: (value: T) => void
}

const FOCUS =
  'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink'

/** Opcje z opisem układają się w listę, a krótkie w przełącznik. */
export function Choice<T extends string>({ legend, hint, value, options, onChange }: ChoiceProps<T>) {
  const name = useId()
  const isList = options.some((option) => option.detail)
  return (
    <fieldset>
      <legend className="mb-2 text-[15px]">
        {legend}
        {hint}
      </legend>
      <div
        className={
          isList
            ? 'divide-y divide-line rounded-xl border border-line'
            : 'grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-neutral p-1'
        }
      >
        {options.map((option) => {
          const input = (
            <input
              type="radio"
              name={name}
              className="peer sr-only"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
          )
          return isList ? (
            <label
              key={option.value}
              className={`group relative flex gap-3 px-3.5 py-3 first:rounded-t-xl last:rounded-b-xl hover:bg-page has-checked:bg-page ${FOCUS}`}
            >
              {input}
              <span
                aria-hidden="true"
                className="mt-0.5 size-[18px] shrink-0 rounded-full border-[1.5px] border-control bg-raised transition-[border-width] duration-150 group-hover:border-ink peer-checked:border-[5.5px] peer-checked:border-ink"
              />
              <span className="min-w-0 leading-snug">
                <span className="block text-[15px] font-medium">{option.label}</span>
                <span className="mt-0.5 block text-sm text-muted">{option.detail}</span>
              </span>
            </label>
          ) : (
            <label
              key={option.value}
              className={`relative rounded-lg px-3 py-2 text-center text-[15px] leading-snug text-muted hover:text-ink has-checked:bg-raised has-checked:font-medium has-checked:text-ink has-checked:shadow-[0_1px_2px_rgb(0_0_0/0.16)] ${FOCUS}`}
            >
              {input}
              {option.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
