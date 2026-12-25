const integer = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0, useGrouping: 'always' })
const compact = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 })

const NBSP = '\u00a0'
const clean = (text: string) => text.replace(/\s/g, NBSP).replace('-', '−')
/** Usuwa „−0” po zaokrągleniu. */
const unsign = (text: string) => (/^−[0,]*$/.test(text) ? text.slice(1) : text)

export const formatInteger = (value: number) => unsign(clean(integer.format(value)))

export const formatMoney = (value: number) => `${formatInteger(value)}${NBSP}zł`

/** Kwota ze znakiem plus albo minus. */
export const formatSignedMoney = (value: number) => {
  const text = formatMoney(value)
  return Math.round(value) > 0 ? `+${text}` : text
}

export const formatMoneyShort = (value: number) => {
  const size = Math.abs(value)
  if (size >= 1e9) return `${clean(compact.format(value / 1e9))}${NBSP}mld`
  if (size >= 1e6) return `${clean(compact.format(value / 1e6))}${NBSP}mln`
  if (size >= 1e3) return `${clean(compact.format(value / 1e3))}${NBSP}tys.`
  return clean(compact.format(value))
}

export const formatPercent = (value: number, maxDigits = 1, minDigits = 0) =>
  `${unsign(
    clean(
      new Intl.NumberFormat('pl-PL', {
        maximumFractionDigits: maxDigits,
        minimumFractionDigits: minDigits,
      }).format(value),
    ),
  )}%`

export const formatSignedPercent = (value: number) => {
  const text = formatPercent(value, 0)
  return Math.round(value) > 0 ? `+${text}` : text
}

function isFew(n: number) {
  return n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14)
}

/** „rok”, „lata” albo „lat” */
export const yearsUnit = (n: number) => (n === 1 ? 'rok' : isFew(n) ? 'lata' : 'lat')

/** „1 rok”, „3 lata”, „20 lat” */
export const formatYears = (n: number) => `${n}${NBSP}${yearsUnit(n)}`

/** „po 1 roku”, „po 20 latach” */
export const formatAfterYears = (n: number) => `po${NBSP}${n}${NBSP}${n === 1 ? 'roku' : 'latach'}`

/** Czyta „7,5”, „7.5”, „-3” i „−3%”. Zwraca null, gdy to nie liczba. */
export function parseNumber(text: string): number | null {
  const normalized = text.replace(/\s|%/g, '').replace(',', '.').replace('−', '-')
  if (!/^-?\d*\.?\d*$/.test(normalized) || !/\d/.test(normalized)) return null
  return Number(normalized)
}

const MULTIPLIERS: Record<string, number> = { k: 1e3, tys: 1e3, mln: 1e6 }

/** Czyta kwoty: „50 000 zł”, „50.000”, „50.000,50”, „50k”, „50 tys.”, „1,5 mln”. */
export function parseMoney(text: string): number | null {
  const compactText = text.toLowerCase().replace(/\s/g, '').replace(/zł$/, '')
  const [, digits, suffix] = compactText.match(/^(.*?)(k|tys|mln)?\.?$/)!
  // Kropka przed trzema cyframi rozdziela tysiące, a nie grosze.
  const isGrouped = /^-?\d{1,3}(\.\d{3})+(,\d*)?$/.test(digits)
  const value = parseNumber(isGrouped ? digits.replaceAll('.', '') : digits)
  return value === null ? null : value * (suffix ? MULTIPLIERS[suffix] : 1)
}
