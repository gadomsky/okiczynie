import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { TAX } from '../config/tax'
import { useReducedMotion } from '../hooks/useMotion'
import { formatAfterYears, formatMoney, formatMoneyShort, formatSignedMoney } from '../lib/format'
import type { Simulation, YearPoint } from '../lib/simulate'
import { describeCrossovers } from '../lib/verdict'
import { Hint } from './Hint'
import { Section } from './Section'

function yearTicks(years: number): number[] {
  const step = [1, 2, 5, 10].find((size) => years / size <= 6) ?? 10
  const ticks = Array.from({ length: Math.floor(years / step) + 1 }, (_, i) => i * step)
  if (ticks[ticks.length - 1] !== years) {
    if (years - ticks[ticks.length - 1] < step / 2) ticks.pop()
    ticks.push(years)
  }
  return ticks
}

const okiLead = ({ oki, regular }: YearPoint) => [regular, Math.max(oki, regular)]
const regularLead = ({ oki, regular }: YearPoint) => [oki, Math.max(oki, regular)]

function LineKey({ account }: { account: 'oki' | 'regular' }) {
  return (
    <svg width="26" height="8" aria-hidden="true" className="shrink-0">
      <line
        x1="1"
        x2="25"
        y1="4"
        y2="4"
        strokeWidth="3"
        stroke={`var(--c-${account})`}
        strokeDasharray={account === 'regular' ? '6 4' : undefined}
      />
    </svg>
  )
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: YearPoint }[] }) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  return (
    <div className="rounded-lg border border-line bg-raised px-3.5 py-3 text-sm">
      <p className="mb-1.5 text-muted">
        {point.year === 0 ? 'Start' : `Sprzedaż ${formatAfterYears(point.year)}`}
      </p>
      <p className="flex items-center gap-2">
        <LineKey account="oki" /> OKI <strong className="ml-auto pl-4">{formatMoney(point.oki)}</strong>
      </p>
      <p className="flex items-center gap-2">
        <LineKey account="regular" /> Zwykłe
        <strong className="ml-auto pl-4">{formatMoney(point.regular)}</strong>
      </p>
      <p className="mt-1.5 flex justify-between border-t border-line pt-1.5">
        OKI wobec zwykłego <strong className="pl-4">{formatSignedMoney(point.oki - point.regular)}</strong>
      </p>
    </div>
  )
}

export function GrowthChart({ simulation }: { simulation: Simulation }) {
  const reduced = useReducedMotion()
  const { points, final, crossovers } = simulation
  const line = {
    type: 'linear',
    strokeWidth: 2.5,
    dot: false,
    isAnimationActive: !reduced,
    animationDuration: 350,
    animationEasing: 'ease-out',
  } as const
  // Wypełnienie między liniami to różnica na korzyść prowadzącego konta.
  const gap = {
    type: 'linear',
    stroke: 'none',
    fillOpacity: 0.16,
    activeDot: false,
    tooltipType: 'none',
    isAnimationActive: !reduced,
    animationDuration: 350,
    animationEasing: 'ease-out',
  } as const
  const activeDot = { r: 5, stroke: 'var(--c-page)', strokeWidth: 2 }

  return (
    <Section
      title="Ile dostaniesz, jeśli sprzedasz wcześniej"
      hint={
        <Hint term="na rękę">
          Każdy punkt to kwota po wszystkich podatkach, gdyby sprzedać całość właśnie wtedy.
        </Hint>
      }
      lead={describeCrossovers(simulation)}
    >
      <ul className="mb-4 flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
        <li className="flex items-center gap-2">
          <LineKey account="oki" /> OKI
        </li>
        <li className="flex items-center gap-2">
          <LineKey account="regular" /> Zwykłe konto
        </li>
        {crossovers.length > 0 && (
          <li className="flex items-center gap-2">
            <svg width="14" height="14" aria-hidden="true">
              <circle cx="7" cy="7" r="5" fill="var(--c-page)" stroke="var(--c-ink)" strokeWidth="2" />
            </svg>
            Przecięcie
          </li>
        )}
      </ul>
      <div className="h-72 sm:h-96">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 288 }}>
          <ComposedChart data={points} margin={{ top: 12, right: 14, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--c-line)" />
            <XAxis
              dataKey="year"
              type="number"
              domain={[0, final.year]}
              ticks={yearTicks(final.year)}
              tickFormatter={(year: number) => (year === 0 ? 'Start' : `${year}. rok`)}
              interval="preserveStartEnd"
              tick={{ fill: 'var(--c-muted)', fontSize: 13 }}
              tickMargin={10}
              height={34}
              tickLine={false}
              axisLine={{ stroke: 'var(--c-control)' }}
            />
            <YAxis
              domain={['auto', 'auto']}
              tickFormatter={formatMoneyShort}
              tick={{ fill: 'var(--c-muted)', fontSize: 13 }}
              width={68}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ stroke: 'var(--c-control)' }}
              isAnimationActive={false}
            />
            <Area {...gap} dataKey={okiLead} fill="var(--c-oki)" />
            <Area {...gap} dataKey={regularLead} fill="var(--c-regular)" />
            <Line {...line} dataKey="regular" name="Zwykłe konto" stroke="var(--c-regular)" strokeDasharray="7 5" activeDot={{ ...activeDot, fill: 'var(--c-regular)' }} />
            <Line {...line} dataKey="oki" name="OKI" stroke="var(--c-oki)" activeDot={{ ...activeDot, fill: 'var(--c-oki)' }} />
            {crossovers.map(({ year, value }) => (
              <ReferenceDot key={year} x={year} y={value} r={6} fill="var(--c-page)" stroke="var(--c-ink)" strokeWidth={2} />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <details className="mt-4">
        <summary className="w-fit text-[15px] text-muted underline decoration-line underline-offset-4 hover:text-ink">
          Pokaż tabelę rok po roku
        </summary>
        <div className="mt-3 max-h-96 overflow-auto rounded-lg border border-line" tabIndex={0} role="region" aria-label="Tabela rok po roku">
          <table className="w-full text-right text-sm whitespace-nowrap">
            <thead className="sticky top-0 bg-raised">
              <tr className="[&>th]:px-3 [&>th]:py-2 [&>th]:font-semibold">
                <th scope="col" className="text-left">Koniec roku</th>
                <th scope="col">Wpłaty</th>
                <th scope="col">OKI na rękę</th>
                <th scope="col">Zwykłe na rękę</th>
                <th scope="col">Różnica</th>
              </tr>
            </thead>
            <tbody>
              {points.slice(1).map((point) => (
                <tr key={point.year} className="border-t border-line [&>*]:px-3 [&>*]:py-1.5">
                  <th scope="row" className="text-left font-normal">
                    {TAX.okiStartYear + point.year - 1}
                  </th>
                  <td>{formatMoney(point.contributed)}</td>
                  <td>{formatMoney(point.oki)}</td>
                  <td>{formatMoney(point.regular)}</td>
                  <td>{formatSignedMoney(point.oki - point.regular)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Section>
  )
}
