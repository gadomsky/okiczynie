import { TAX } from '../config/tax'
import { formatMoney } from '../lib/format'
import { Swatch } from './Section'

const GROUPS = [
  {
    account: 'oki',
    title: 'OKI często wygrywa, gdy',
    points: [
      `masz aktywa z ulgą i mieścisz się w limicie ${formatMoney(TAX.reliefLimit)}`,
      'dobrze zarabiasz i często sprzedajesz',
      'dostajesz wysokie dywidendy',
    ],
  },
  {
    account: 'regular',
    title: 'Zwykłe konto często wygrywa, gdy',
    points: [
      'zysk jest mały albo tracisz, a aktywa nie mieszczą się w limicie',
      'trzymasz zagraniczne akcje lub ETF-y przez kilkadziesiąt lat',
      'masz straty, które odliczysz od innych zysków',
    ],
  },
] as const

export function WhenItPays() {
  return (
    <section aria-label="Kiedy które konto wygrywa" className="mx-auto mt-24 max-w-6xl px-4 sm:px-8">
      <div className="grid gap-4 md:grid-cols-2">
        {GROUPS.map(({ account, title, points }) => (
          <div key={account} className="verdict rounded-3xl p-6 sm:p-8" data-winner={account}>
            <h2 className="flex items-baseline gap-2.5 text-xl font-semibold tracking-tight sm:text-2xl">
              <Swatch account={account} /> {title}
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 marker:text-muted">
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
