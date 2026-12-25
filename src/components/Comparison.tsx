import type { CSSProperties } from 'react'
import { useAnimatedNumber } from '../hooks/useMotion'
import { formatMoney, formatSignedMoney } from '../lib/format'
import type { Simulation } from '../lib/simulate'
import { Section, Swatch } from './Section'

const Money = ({ value, signed }: { value: number; signed?: boolean }) => {
  const shown = useAnimatedNumber(value)
  return <>{signed ? formatSignedMoney(shown) : formatMoney(shown)}</>
}

interface RowProps {
  account: 'oki' | 'regular'
  name: string
  net: number
  tax: number
  contributed: number
  scale: number
}

function AccountRow({ account, name, net, tax, contributed, scale }: RowProps) {
  const width = (value: number) => `${scale > 0 ? (Math.max(value, 0) / scale) * 100 : 0}%`
  const isRefund = tax < -0.5
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="flex items-center gap-2 font-semibold">
          <Swatch account={account} /> {name}
        </h3>
        <p className="font-display text-2xl font-semibold tracking-tight">
          <Money value={net} />
        </p>
      </div>
      <div className="relative mt-2 flex h-8 gap-0.5" aria-hidden="true">
        <div className={`glide rounded-l-[4px] ${account === 'oki' ? 'bg-oki' : 'bg-regular'}`} style={{ width: width(net), flex: 'none' }} />
        <div
          className="hatch glide rounded-r-[4px]"
          style={{ width: width(tax), flex: 'none', '--hatch': `var(--c-${account})` } as CSSProperties}
        />
        <div className="glide absolute -inset-y-1 w-0.5 bg-ink" style={{ left: width(contributed) }} />
      </div>
      <p className="mt-2 text-[15px] text-muted">
        {isRefund ? 'Odliczenie straty, już doliczone: ' : 'Suma podatków: '}
        <strong className="font-semibold text-ink">
          <Money value={Math.abs(tax)} />
        </strong>
      </p>
    </div>
  )
}

export function Comparison({ simulation }: { simulation: Simulation }) {
  const { final, difference } = simulation
  const scale = 1.01 * Math.max(
    final.oki + Math.max(final.okiTax, 0),
    final.regular + Math.max(final.regularTax, 0),
    final.contributed,
  )
  const shared = { contributed: final.contributed, scale }
  return (
    <Section title="Co zostaje, a co zabiera podatek">
      <div className="space-y-7">
        <AccountRow account="oki" name="OKI" net={final.oki} tax={final.okiTax} {...shared} />
        <AccountRow account="regular" name="Zwykłe konto" net={final.regular} tax={final.regularTax} {...shared} />
      </div>
      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-3 w-5 rounded-[3px] bg-control" /> na rękę
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="hatch h-3 w-5 rounded-[3px]" style={{ '--hatch': 'var(--c-control)' } as CSSProperties} /> podatki
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-4 w-0.5 bg-ink" /> Twoje wpłaty: {formatMoney(final.contributed)}
        </li>
      </ul>
      <p className="mt-5 flex flex-wrap items-baseline justify-between gap-x-4 border-t border-line pt-4">
        <span>Różnica na rękę (OKI minus zwykłe)</span>
        <strong className="font-display text-2xl font-semibold tracking-tight">
          <Money value={difference} signed />
        </strong>
      </p>
    </Section>
  )
}
