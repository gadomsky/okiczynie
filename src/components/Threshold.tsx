import { formatPercent } from '../lib/format'
import { RETURN_RANGE } from '../config/app'
import type { Zone } from '../lib/simulate'
import { describeZones } from '../lib/verdict'
import { Hint } from './Hint'
import { Section } from './Section'

const { min, max } = RETURN_RANGE
const position = (value: number) => ((value - min) / (max - min)) * 100
const ZONE_STYLE = { oki: 'bg-oki', regular: 'bg-regular', tie: 'bg-neutral' }
const ZONE_NAME = { oki: 'OKI', regular: 'Zwykłe konto', tie: 'Remis' }
const TICKS = Array.from({ length: Math.floor((max - min) / 5) + 1 }, (_, i) => min + i * 5)

export function Threshold({ zones, returnPct }: { zones: Zone[]; returnPct: number }) {
  const { title, detail } = describeZones(zones)
  const used = (['oki', 'regular', 'tie'] as const).filter((w) => zones.some((z) => z.winner === w))
  return (
    <Section
      title={title}
      hint={
        <Hint term="próg opłacalności">
          Zwrot, przy którym oba konta dają tyle samo. Liczymy go dla Twojej kwoty, czasu i ustawień.
        </Hint>
      }
      lead={detail}
    >
      <div className="pt-7" aria-hidden="true">
        <div className="relative">
          <div className="flex h-6 gap-0.5 overflow-hidden rounded-[4px]">
            {zones.map((zone, i) => (
              <div key={i} className={`glide ${ZONE_STYLE[zone.winner]}`} style={{ width: `${position(zone.to) - position(zone.from)}%` }} />
            ))}
          </div>
          <div className="glide absolute -top-1.5 -bottom-1.5 w-0.5 -translate-x-1/2 bg-ink" style={{ left: `${position(returnPct)}%` }} />
          <p
            className="glide absolute bottom-full mb-2 text-sm font-semibold whitespace-nowrap"
            style={{ left: `${position(returnPct)}%`, transform: `translateX(-${position(returnPct)}%)` }}
          >
            Twój zwrot: {formatPercent(returnPct, 2)}
          </p>
        </div>
        <div className="relative mt-2.5 h-5 text-sm text-muted">
          {TICKS.map((tick) => (
            <span key={tick} className="absolute" style={{ left: `${position(tick)}%`, transform: `translateX(-${position(tick)}%)` }}>
              {formatPercent(tick)}
            </span>
          ))}
        </div>
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
        {used.map((winner) => (
          <li key={winner} className="flex items-center gap-2">
            <span aria-hidden="true" className={`size-3 rounded-[3px] ${ZONE_STYLE[winner]}`} />
            {ZONE_NAME[winner]}:{' '}
            {zones
              .filter((zone) => zone.winner === winner)
              .map((zone) => `${formatPercent(zone.from)} do ${formatPercent(zone.to)}`)
              .join(', ')}
          </li>
        ))}
      </ul>
    </Section>
  )
}
