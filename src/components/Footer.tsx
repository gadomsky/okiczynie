import { TAX } from '../config/tax'

const ASSUMPTIONS = [
  'Zwrot jest równy co roku. Prawdziwa giełda tak nie działa.',
  'Nie liczymy prowizji ani kosztów przewalutowania.',
  `Symulacja zaczyna się 1 stycznia ${TAX.okiStartYear}, a stopa NBP od ${TAX.okiStartYear + 1} się nie zmienia.`,
  'Średnią wartość aktywów liczymy z początku i końca roku. Naprawdę liczy się ją z wycen z każdego dnia.',
  'Podatek OKI pobieramy z konta na koniec każdego roku. Naprawdę płacisz go do 31 maja następnego roku.',
  'Podział kwoty między konta ustalasz raz i trzymasz się go do końca.',
  'Wykorzystana część limitu to stała kwota.',
  'Kwoty nie uwzględniają inflacji.',
]

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-12 pb-28 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Najpierw sprawdź IKE i IKZE</h2>
          <p className="mt-3 max-w-[45ch] text-muted">
            Te konta mają osobne ulgi podatkowe i roczne limity wpłat. Ta strona ich nie porównuje.
          </p>
        </div>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Co zakładamy</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted marker:text-control">
            {ASSUMPTIONS.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-2">
          <p className="font-semibold">To symulacja, nie porada inwestycyjna ani podatkowa.</p>
          <p className="mt-2 text-sm text-muted">
            Liczymy wejścia na stronę przez GoatCounter, bez ciasteczek. Kwot z kalkulatora nie wysyłamy.
          </p>
        </div>
      </div>
    </footer>
  )
}
