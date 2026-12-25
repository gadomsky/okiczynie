/** Wszystkie stawki i limity podatkowe. Jedyne miejsce, w którym się je zmienia. */
export const TAX = {
  /** Zwykłe konto: podatek od zysku i od dywidend. */
  capitalGainsRate: 0.19,

  /** Pierwszy rok działania OKI. Pierwszy rok symulacji. */
  okiStartYear: 2027,
  /** Stawka OKI w pierwszym roku, w procentach. */
  okiFirstYearRatePct: 0.85,
  /** Od 2028: tyle procent stopy referencyjnej NBP wynosi stawka OKI. */
  okiNbpSharePct: 19,
  /** Najniższa możliwa stawka OKI, w procentach. */
  okiMinRatePct: 0.1,

  /** Najmniejszy udział aktywów kwalifikowanych w ETF-ie z ulgą, w procentach. */
  reliefMinQualifiedPct: 70,
  /** Limit bez podatku dla aktywów z ulgą. Jeden na osobę. */
  reliefLimit: 100_000,
  /** Pierwszy rok, w którym limit jest waloryzowany. */
  limitIndexationStartYear: 2030,

  /** Domyślna stopa NBP. 19% z 4,5% to 0,855%, w dół: 0,85%, tyle co w 2027. */
  defaultNbpPct: 4.5,
} as const
