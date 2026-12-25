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
  /** Łączny limit bez podatku dla aktywów z ulgą. Jeden na osobę. */
  reliefLimit: 100_000,
  /** Limit dla obligacji oszczędnościowych i lokat. Mieści się w łącznym limicie. */
  savingsLimit: 25_000,
  /** Pierwszy rok, w którym limity są waloryzowane. */
  limitIndexationStartYear: 2030,
  /** Po waloryzacji limit zaokrągla się w dół do pełnych tylu złotych. */
  limitRounding: 100,

  /** Domyślna stopa referencyjna NBP, w procentach. Stan z grudnia 2026. */
  defaultNbpPct: 3.75,
} as const
