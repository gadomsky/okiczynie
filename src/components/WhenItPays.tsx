import { TAX } from '../config/tax'
import { formatPercent } from '../lib/format'
import { Swatch } from './Section'

const GROUPS = [
  {
    account: 'oki',
    title: 'OKI często wygrywa, gdy',
    points: [
      'masz aktywa z ulgą i mieścisz się w limicie bez podatku',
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
      <div className="mt-10 max-w-[65ch]">
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Masz już akcje na zwykłym koncie?</h2>
        <p className="mt-3 text-muted">
          Nie przeniesiesz ich do OKI. Musisz je sprzedać, rozliczyć {formatPercent(TAX.capitalGainsRate * 100)} od
          zysku i wpłacić gotówkę. Symulacja zakłada, że zaczynasz od gotówki, więc tego podatku nie liczy.
        </p>
      </div>
    </section>
  )
}
