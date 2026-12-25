import type { CSSProperties } from 'react'
import { formatMoneyShort } from '../lib/format'
import type { Simulation } from '../lib/simulate'

/** Szybki obraz wyniku obok werdyktu. Dokładne liczby są niżej, w porównaniu. */
export function ResultColumns({ simulation }: { simulation: Simulation }) {
  const { final } = simulation
  const columns = [
    { account: 'oki', name: 'OKI', net: final.oki, tax: Math.max(final.okiTax, 0) },
    { account: 'regular', name: 'Zwykłe', net: final.regular, tax: Math.max(final.regularTax, 0) },
  ] as const
  const scale = Math.max(...columns.map(({ net, tax }) => net + tax), 1)
  return (
    <div aria-hidden="true" className="hidden items-end gap-4 lg:flex">
      {columns.map(({ account, name, net, tax }) => (
        <div key={account} className="w-28 text-center">
          <div className="flex h-52 flex-col justify-end gap-0.5">
            <div
              className="hatch glide-y rounded-t-md"
              style={{ height: `${(tax / scale) * 100}%`, '--hatch': `var(--c-${account})` } as CSSProperties}
            />
            <div
              className={`glide-y rounded-b-md ${account === 'oki' ? 'bg-oki' : 'bg-regular'}`}
              style={{ height: `${(net / scale) * 100}%` }}
            />
          </div>
          <p className="mt-2.5 text-[15px] font-semibold">{name}</p>
          <p className="text-sm text-muted">{formatMoneyShort(net)} zł</p>
        </div>
      ))}
    </div>
  )
}
