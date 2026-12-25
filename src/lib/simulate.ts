import { RETURN_RANGE } from '../config/app'
import { TAX } from '../config/tax'

export type SaleMode = 'end' | 'yearly'
/** relief: polskie akcje i ETF-y z ulgą; savings: obligacje oszczędnościowe i lokaty; foreign: bez ulgi. */
export type Asset = 'relief' | 'savings' | 'foreign'
export type Winner = 'oki' | 'regular' | 'tie'

/** Ustawienia symulacji. Pola z końcówką Pct są w procentach (7 = 7%). */
export interface Settings {
  initial: number
  /** Dopłata na początku każdego roku, także pierwszego. */
  contribution: number
  asset: Asset
  returnPct: number
  years: number
  nbpPct: number
  /** Część zwrotu wypłacana jako dywidenda. */
  dividendPct: number
  saleMode: SaleMode
  /** Część limitu zajęta przez inne aktywa, stała kwota w zł. */
  usedLimit: number
  indexationPct: number
  /** Strata na zwykłym koncie obniża podatek od innych zysków. */
  deductLoss: boolean
}

export interface YearPoint {
  year: number
  contributed: number
  oki: number
  regular: number
  okiTax: number
  /** Suma podatków przy sprzedaży w tym roku. Ujemna, gdy odliczenie straty przewyższa podatki. */
  regularTax: number
}

export interface Crossover {
  year: number
  value: number
}

export interface Simulation {
  points: YearPoint[]
  final: YearPoint
  /** OKI minus zwykłe konto. */
  difference: number
  /** Różnica względem wyższego wyniku. */
  relativeDifference: number
  crossovers: Crossover[]
}

export interface Zone {
  from: number
  to: number
  winner: Winner
}

export interface HeatCell {
  returnPct: number
  years: number
  difference: number
  relativeDifference: number
}

export interface Split {
  okiInitial: number
  regularInitial: number
  okiContribution: number
  regularContribution: number
  result: number
  /** Przewaga nad lepszym z dwóch kont użytych osobno. */
  gain: number
  /** Lepsze z dwóch kont użytych osobno. */
  bestSingle: 'oki' | 'regular'
  /** Każdy podział daje ten sam wynik. */
  indifferent: boolean
}

/** Kwoty mniejsze od tej traktujemy jako błąd arytmetyki, nie różnicę. */
export const MONEY_EPSILON = 0.005

/** Stawka OKI wynikająca ze stopy NBP, w procentach. Liczona na liczbach całkowitych. */
export function okiRateFromNbpPct(nbpPct: number): number {
  const nbpHundredths = Math.round(nbpPct * 100)
  const rateHundredths = Math.floor((TAX.okiNbpSharePct * nbpHundredths) / 100)
  return Math.max(rateHundredths / 100, TAX.okiMinRatePct)
}

export function okiRatePct(calendarYear: number, nbpPct: number): number {
  return calendarYear <= TAX.okiStartYear ? TAX.okiFirstYearRatePct : okiRateFromNbpPct(nbpPct)
}

/** Limit wolny od podatku przed waloryzacją. Zero dla aktywów bez ulgi. */
export function baseLimit(asset: Asset): number {
  if (asset === 'foreign') return 0
  return asset === 'savings' ? TAX.savingsLimit : TAX.reliefLimit
}

/** Limit wolny od podatku dostępny w danym roku. Zaokrąglany w dół po każdej waloryzacji. */
export function availableLimit(
  calendarYear: number,
  s: Pick<Settings, 'asset' | 'usedLimit' | 'indexationPct'>,
): number {
  let limit = baseLimit(s.asset)
  for (let year = TAX.limitIndexationStartYear; year <= calendarYear; year++) {
    const units = (limit * (100 + s.indexationPct)) / 100 / TAX.limitRounding
    // Drobny dodatek chroni pełne setki przed błędem zmiennego przecinka.
    limit = Math.floor(units + 1e-6) * TAX.limitRounding
  }
  return Math.max(0, limit - s.usedLimit)
}

type OnYear = (year: number, net: number, taxPaid: number) => void

function runOki(s: Settings, initial: number, contribution: number, onYear?: OnYear): number {
  const r = s.returnPct / 100
  let value = initial
  let taxPaid = 0
  for (let year = 1; year <= s.years; year++) {
    const calendarYear = TAX.okiStartYear + year - 1
    const start = value + contribution
    const end = start * (1 + r)
    const average = (start + end) / 2
    const taxable = Math.max(average - availableLimit(calendarYear, s), 0)
    const tax = (taxable * okiRatePct(calendarYear, s.nbpPct)) / 100
    value = end - tax
    taxPaid += tax
    onYear?.(year, value, taxPaid)
  }
  return value
}

function runRegular(s: Settings, initial: number, contribution: number, onYear?: OnYear): number {
  const r = s.returnPct / 100
  const d = s.dividendPct / 100
  const rate = TAX.capitalGainsRate
  // Ujemny podatek oznacza odliczenie straty od innych zysków.
  const saleTax = (gain: number) => (gain > 0 || s.deductLoss ? gain * rate : 0)

  let value = initial
  let cost = initial
  let taxPaid = 0
  let net = initial
  for (let year = 1; year <= s.years; year++) {
    const start = value + contribution
    cost += contribution
    const dividend = start * d
    const dividendTax = dividend * rate
    value = start * (1 + r - d) + dividend - dividendTax
    cost += dividend - dividendTax
    taxPaid += dividendTax

    const taxOnSale = saleTax(value - cost)
    net = value - taxOnSale
    onYear?.(year, net, taxPaid + taxOnSale)

    if (s.saleMode === 'yearly') {
      taxPaid += taxOnSale
      value = net
      cost = net
    }
  }
  return net
}

function relative(oki: number, regular: number): number {
  const base = Math.max(oki, regular)
  return base > 0 ? (oki - regular) / base : 0
}

function winnerOf(difference: number): Winner {
  if (Math.abs(difference) < MONEY_EPSILON) return 'tie'
  return difference > 0 ? 'oki' : 'regular'
}

/** Miejsca, w których prowadzenie przechodzi z jednego konta na drugie. */
function findCrossovers(points: YearPoint[]): Crossover[] {
  const found: Crossover[] = []
  let previous: YearPoint | null = null
  for (const point of points) {
    const diff = point.oki - point.regular
    if (winnerOf(diff) === 'tie') continue
    if (previous) {
      const before = previous.oki - previous.regular
      if (before * diff < 0) {
        const t = before / (before - diff)
        found.push({
          year: previous.year + t * (point.year - previous.year),
          value: previous.oki + t * (point.oki - previous.oki),
        })
      }
    }
    previous = point
  }
  return found
}

export function simulate(s: Settings): Simulation {
  const points: YearPoint[] = [
    {
      year: 0,
      contributed: s.initial,
      oki: s.initial,
      regular: s.initial,
      okiTax: 0,
      regularTax: 0,
    },
  ]
  runOki(s, s.initial, s.contribution, (year, net, tax) => {
    points.push({
      year,
      contributed: s.initial + s.contribution * year,
      oki: net,
      regular: 0,
      okiTax: tax,
      regularTax: 0,
    })
  })
  runRegular(s, s.initial, s.contribution, (year, net, tax) => {
    points[year].regular = net
    points[year].regularTax = tax
  })
  const final = points[points.length - 1]
  return {
    points,
    final,
    difference: final.oki - final.regular,
    relativeDifference: relative(final.oki, final.regular),
    crossovers: findCrossovers(points),
  }
}

function finalDifference(s: Settings): number {
  return runOki(s, s.initial, s.contribution) - runRegular(s, s.initial, s.contribution)
}

const ZONE_STEP = 0.25
const MIN_TIE_WIDTH = 0.1

/**
 * Dzieli zakres zwrotów na strefy, w których wygrywa jedno konto.
 * Siatka co 0,25 pkt proc., granice doprecyzowane bisekcją.
 */
export function findZones(s: Settings): Zone[] {
  const { min, max } = RETURN_RANGE
  const winnerAt = (returnPct: number) => winnerOf(finalDifference({ ...s, returnPct }))

  const zones: Zone[] = []
  let current: Zone = { from: min, to: min, winner: winnerAt(min) }
  const steps = Math.round((max - min) / ZONE_STEP)
  for (let i = 1; i <= steps; i++) {
    const x = min + i * ZONE_STEP
    const winner = winnerAt(x)
    if (winner !== current.winner) {
      let low = x - ZONE_STEP
      let high = x
      for (let k = 0; k < 40; k++) {
        const middle = (low + high) / 2
        if (winnerAt(middle) === current.winner) low = middle
        else high = middle
      }
      current.to = high
      zones.push(current)
      current = { from: high, to: x, winner }
    }
    current.to = x
  }
  zones.push(current)

  // Punktowy remis to samo przecięcie, a nie osobna strefa.
  const merged: Zone[] = []
  for (const zone of zones) {
    if (zones.length > 1 && zone.winner === 'tie' && zone.to - zone.from < MIN_TIE_WIDTH) continue
    const last = merged[merged.length - 1]
    if (last?.winner === zone.winner) last.to = zone.to
    else merged.push({ ...zone, from: last ? last.to : min })
  }
  merged[merged.length - 1].to = max
  return merged
}

export function heatmap(s: Settings, returns: readonly number[], years: readonly number[]): HeatCell[][] {
  return returns.map((returnPct) => {
    const { points } = simulate({ ...s, returnPct, years: Math.max(...years) })
    return years.map((year) => {
      const { oki, regular } = points[year]
      return {
        returnPct,
        years: year,
        difference: oki - regular,
        relativeDifference: relative(oki, regular),
      }
    })
  })
}

/** Maksimum funkcji wklęsłej na odcinku. */
function maximize(f: (x: number) => number, max: number): number {
  let low = 0
  let high = max
  for (let i = 0; i < 45 && high - low > 0.01; i++) {
    const a = low + (high - low) / 3
    const b = high - (high - low) / 3
    if (f(a) < f(b)) low = a
    else high = b
  }
  return (low + high) / 2
}

/**
 * Najlepszy podział kwoty początkowej i dopłat między oba konta.
 * Wynik OKI jest wklęsły względem wpłat, a zwykłego konta liniowy,
 * więc wystarczy zagnieżdżone wyszukiwanie trójkowe.
 */
export function optimalSplit(s: Settings): Split {
  const total = (a: number, b: number) =>
    runOki(s, a, b) + runRegular(s, s.initial - a, s.contribution - b)
  const bestContribution = (a: number) =>
    s.contribution > 0 ? maximize((b) => total(a, b), s.contribution) : 0

  const a = s.initial > 0 ? maximize((x) => total(x, bestContribution(x)), s.initial) : 0
  const allOki = total(s.initial, s.contribution)
  const allRegular = total(0, 0)

  // Przy praktycznie równym wyniku wybieramy prostszy podział, najpierw jedno konto.
  const candidates: [number, number][] = [
    [s.initial, s.contribution],
    [0, 0],
    [s.initial, 0],
    [0, s.contribution],
    [s.initial, bestContribution(s.initial)],
    [0, bestContribution(0)],
    [a, 0],
    [a, s.contribution],
    [a, bestContribution(a)],
  ]
  const results = candidates.map(([x, y]) => total(x, y))
  const best = Math.max(...results)
  const index = results.findIndex((value) => value >= best - 0.5)
  const [okiInitial, okiContribution] = candidates[index]
  const result = results[index]

  return {
    okiInitial,
    regularInitial: s.initial - okiInitial,
    okiContribution,
    regularContribution: s.contribution - okiContribution,
    result,
    gain: result - Math.max(allOki, allRegular),
    bestSingle: allOki >= allRegular ? 'oki' : 'regular',
    indifferent: best - Math.min(allOki, allRegular) < 0.5,
  }
}
