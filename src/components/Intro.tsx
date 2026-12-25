import type { ReactNode } from 'react'
import { TAX } from '../config/tax'
import { formatMoney, formatPercent } from '../lib/format'
import { Swatch } from './Section'

const BARS = 8
const WIDTH = 200
const HEIGHT = 84
const BAR_WIDTH = 19
const PITCH = (WIDTH - BAR_WIDTH) / (BARS - 1)

/** Schemat, nie dane: kiedy konto pobiera podatek. Kreskowany kawałek to podatek. */
function TaxDiagram({ account }: { account: 'oki' | 'regular' }) {
  const color = `var(--c-${account})`
  const pattern = `tax-${account}`
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full max-w-60" aria-hidden="true">
      <defs>
        <pattern id={pattern} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="2.2" height="5" fill={color} />
        </pattern>
      </defs>
      {Array.from({ length: BARS }, (_, i) => {
        const total = 26 + 58 * (i / (BARS - 1)) ** 1.35
        const tax = account === 'oki' ? 6 : i === BARS - 1 ? 24 : 0
        const x = i * PITCH
        const top = HEIGHT - total
        return (
          <g key={i} className="rise" style={{ animationDelay: `${i * 45}ms` }}>
            {tax > 0 && <rect x={x} y={top} width={BAR_WIDTH} height={tax} rx="1.5" fill={`url(#${pattern})`} />}
            <rect
              x={x}
              y={top + (tax ? tax + 2 : 0)}
              width={BAR_WIDTH}
              height={total - (tax ? tax + 2 : 0)}
              rx="2"
              fill={color}
              opacity={account === 'regular' && tax === 0 ? 0.45 : 1}
            />
          </g>
        )
      })}
    </svg>
  )
}

function Account({ account, name, children }: { account: 'oki' | 'regular'; name: string; children: ReactNode }) {
  return (
    <div>
      <TaxDiagram account={account} />
      <h2 className="mt-3 flex items-center gap-2 font-semibold">
        <Swatch account={account} /> {name}
      </h2>
      <p className="mt-1 text-[15px] leading-snug text-muted">{children}</p>
    </div>
  )
}

export function Intro() {
  return (
    <div className="grid gap-8 pt-9 pb-9 sm:pt-14 sm:pb-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
      <div>
        <h1 className="text-[clamp(2.4rem,6vw,4.25rem)] leading-[1.06] font-bold tracking-[-0.035em]">
          <span className="underline decoration-oki decoration-[0.09em] underline-offset-[0.12em]">OKI</span> czy{' '}
          <span className="underline decoration-regular decoration-[0.09em] underline-offset-[0.12em]">
            zwykłe konto
          </span>
          ?
        </h1>
        <p className="mt-6 max-w-[54ch] text-lg leading-relaxed text-pretty">
          Osobiste Konto Inwestycyjne, czyli OKI, działa od 1 stycznia {TAX.okiStartYear}. Nie płacisz w nim
          podatku od zysków. Płacisz za to co roku od wartości tego, co masz, nawet gdy tracisz.
        </p>
        <p className="mt-3 max-w-[54ch] text-lg leading-relaxed text-pretty">
          <strong className="font-semibold">Dlatego OKI nie zawsze się opłaca.</strong> Tutaj sprawdzisz, co
          wyjdzie lepiej dla Twojej kwoty.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-5 self-end sm:gap-10">
        <Account account="oki" name="OKI">
          Mały podatek co roku: {formatPercent(TAX.okiFirstYearRatePct, 2)} wartości w {TAX.okiStartYear}. Z ulgą
          pierwsze {formatMoney(TAX.reliefLimit)} jest bez podatku, a dla obligacji oszczędnościowych i lokat{' '}
          {formatMoney(TAX.savingsLimit)}.
        </Account>
        <Account account="regular" name="Zwykłe konto">
          {formatPercent(TAX.capitalGainsRate * 100)} od zysku, dopiero gdy sprzedasz. Bez zysku nie ma podatku.
          Od dywidend płacisz od razu.
        </Account>
      </div>
    </div>
  )
}
