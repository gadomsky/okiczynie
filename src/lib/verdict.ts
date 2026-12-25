import { TIE_THRESHOLD } from '../config/app'
import { formatAfterYears, formatMoney, formatPercent } from './format'
import { MONEY_EPSILON } from './simulate'
import type { Settings, Simulation, Split, Winner, Zone } from './simulate'

/** Mniejszej różnicy nie widać po zaokrągleniu do złotówki. */
const VISIBLE = 0.5
const TIE_TEXT = `mniej niż ${formatPercent(TIE_THRESHOLD * 100)} wyniku`

export interface Verdict {
  winner: Winner
  /** Różnica na rękę, zawsze dodatnia. */
  amount: number
  reason: string
}

export function getVerdict(s: Settings, sim: Simulation): Verdict {
  const { difference } = sim
  const amount = Math.abs(difference)
  const winner: Winner =
    amount < VISIBLE || Math.abs(sim.relativeDifference) < TIE_THRESHOLD
      ? 'tie'
      : difference > 0
        ? 'oki'
        : 'regular'
  return { winner, amount, reason: getReason(s, sim, winner) }
}

function getReason(s: Settings, { final, difference }: Simulation, winner: Winner): string {
  const okiTax = formatMoney(final.okiTax)
  const regularTax = formatMoney(final.regularTax)
  const isRefund = final.regularTax < -MONEY_EPSILON

  if (final.contributed === 0) return 'Wpisz kwotę, żeby porównać oba konta.'

  if (winner === 'tie') {
    if (Math.abs(difference) < VISIBLE) {
      return final.okiTax < MONEY_EPSILON && Math.abs(final.regularTax) < MONEY_EPSILON
        ? 'Na żadnym koncie nie płacisz podatku, więc wynik jest taki sam.'
        : 'Różnica między kontami jest mniejsza niż złotówka.'
    }
    const better = difference > 0 ? 'OKI' : 'Zwykłe konto'
    return `${better} daje tylko o ${formatMoney(Math.abs(difference))} więcej, czyli ${TIE_TEXT}.`
  }

  if (winner === 'oki') {
    if (final.okiTax > final.regularTax) {
      return `Suma podatków w OKI jest wyższa: ${okiTax} wobec ${regularTax}. OKI i tak wygrywa, bo liczy się też moment, w którym płacisz.`
    }
    return final.okiTax < MONEY_EPSILON
      ? `Mieścisz się w limicie bez podatku, więc w OKI nie płacisz nic. Na zwykłym koncie oddajesz ${regularTax}.`
      : `W OKI oddajesz łącznie ${okiTax} podatku, a na zwykłym koncie ${regularTax}.`
  }

  if (isRefund) {
    const saved = formatMoney(-final.regularTax)
    return final.okiTax < MONEY_EPSILON
      ? `Stratę ze zwykłego konta odliczysz od innych zysków i oszczędzisz ${saved}. W OKI nie ma czego odliczyć.`
      : `Na zwykłym koncie odliczysz stratę i oszczędzisz ${saved}. W OKI straty nie odliczysz, a podatek i tak wynosi ${okiTax}.`
  }
  if (final.regularTax < MONEY_EPSILON) {
    return `Nie ma zysku, więc zwykłe konto nie pobiera podatku. OKI liczy go od wartości aktywów i zabiera ${okiTax}.`
  }
  if (final.okiTax > final.regularTax) {
    return `Podatek OKI od wartości aktywów to łącznie ${okiTax}. Na zwykłym koncie oddajesz ${regularTax}.`
  }
  return s.saleMode === 'end'
    ? `OKI pobiera podatek co roku. Na zwykłym koncie podatek od wzrostu kursu płacisz dopiero przy sprzedaży, więc te pieniądze dłużej dla Ciebie pracują.`
    : `OKI pobiera podatek od całej wartości aktywów, a zwykłe konto tylko od zysku.`
}

export interface ThresholdText {
  title: string
  detail: string
}

const range = (zone: Zone) =>
  `między ${formatPercent(zone.from)} a ${formatPercent(zone.to)}`

const LOSES_TO = {
  tie: 'oba konta dają tyle samo',
  regular: 'lepsze jest zwykłe konto',
  mixed: 'OKI nie ma przewagi',
} as const

/** Co dzieje się w strefach, w których OKI nie wygrywa. */
function describeOthers(zones: Zone[]): string {
  const winners = new Set(zones.map((zone) => zone.winner))
  if (winners.size > 1) return LOSES_TO.mixed
  return winners.has('tie') ? LOSES_TO.tie : LOSES_TO.regular
}

export function describeZones(zones: Zone[]): ThresholdText {
  const last = zones.length - 1
  const scope = `od ${formatPercent(zones[0].from)} do ${formatPercent(zones[last].to)}`
  const okiZones = zones.filter((zone) => zone.winner === 'oki')

  if (okiZones.length === 0) {
    const onlyTie = zones.every((zone) => zone.winner === 'tie')
    return {
      title: onlyTie ? 'Oba konta dają tyle samo' : 'OKI nie wygrywa przy żadnym zwrocie',
      detail: `Sprawdzony zakres: ${scope} rocznie.`,
    }
  }
  if (zones.length === 1) {
    return {
      title: 'OKI wygrywa przy każdym zwrocie',
      detail: `Nie ma progu w zakresie ${scope} rocznie.`,
    }
  }

  const others = describeOthers(zones.filter((zone) => zone.winner !== 'oki'))
  if (okiZones.length === 1 && zones[last].winner === 'oki') {
    // Remis kończy się tam, gdzie zaczyna się zysk, więc „od 0%” znaczy „powyżej 0%”.
    const word = zones[last - 1].winner === 'tie' ? 'powyżej' : 'od'
    return {
      title: `OKI wygrywa ${word} ${formatPercent(zones[last].from)} rocznie`,
      detail: `Poniżej tego progu ${others}.`,
    }
  }
  if (okiZones.length === 1 && zones[0].winner === 'oki') {
    return {
      title: `OKI wygrywa do ${formatPercent(zones[0].to)} rocznie`,
      detail: `Powyżej tego progu ${others}.`,
    }
  }
  return {
    title: `OKI wygrywa ${okiZones.map(range).join(' oraz ')} rocznie`,
    detail: `Jest więcej niż jeden próg. W pozostałych przypadkach ${others}.`,
  }
}

export function describeSplit(s: Settings, split: Split): ThresholdText {
  if (s.initial + s.contribution === 0) {
    return { title: 'Nie ma czego dzielić', detail: 'Wpisz kwotę początkową albo dopłatę.' }
  }
  if (split.indifferent || split.result < VISIBLE) {
    return { title: 'Podział nie ma znaczenia', detail: 'Każdy daje ten sam wynik na rękę.' }
  }
  const okiTotal = split.okiInitial + split.okiContribution
  const regularTotal = split.regularInitial + split.regularContribution
  if (regularTotal < 0.5) {
    return { title: 'Wszystko do OKI', detail: 'Podział na dwa konta nic tu nie poprawi.' }
  }
  if (okiTotal < 0.5) {
    return { title: 'Wszystko na zwykłe konto', detail: 'Podział na dwa konta nic tu nie poprawi.' }
  }
  if (split.gain < split.result * TIE_THRESHOLD) {
    const single = split.bestSingle === 'oki' ? 'w OKI' : 'na zwykłym koncie'
    return {
      title: 'Podział prawie nic nie da',
      detail: `Najlepszy daje tylko o ${formatMoney(split.gain)} więcej niż cała kwota ${single}, czyli ${TIE_TEXT}.`,
    }
  }
  return {
    title: `Podziel i zyskaj ${formatMoney(split.gain)}`,
    detail: `Tyle więcej dostaniesz ${formatAfterYears(s.years)} niż z całą kwotą na lepszym z kont.`,
  }
}

const ACCOUNT_NAME = { oki: 'OKI', regular: 'zwykłe konto' } as const

/** Kto prowadzi i od którego roku. */
export function describeCrossovers({ points, crossovers }: Simulation): string {
  if (points.every((point) => Math.abs(point.oki - point.regular) < VISIBLE)) {
    return 'Linie się pokrywają. Oba konta dają tyle samo.'
  }
  if (crossovers.length === 0) return 'Linie się nie przecinają. Prowadzenie się nie zmienia.'
  const changes = crossovers.map(({ year }) => {
    const index = Math.min(Math.floor(year) + 1, points.length - 1)
    const point = points[index]
    const leader = point.oki > point.regular ? ACCOUNT_NAME.oki : ACCOUNT_NAME.regular
    return `od ${index}. roku prowadzi ${leader}`
  })
  const text = changes.join(', a ')
  return `${text[0].toUpperCase()}${text.slice(1)}.`
}
