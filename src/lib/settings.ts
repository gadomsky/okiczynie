import { RETURN_RANGE } from '../config/app'
import { TAX } from '../config/tax'
import { baseLimit, type Asset, type Settings } from './simulate'

export const DEFAULTS: Settings = {
  initial: 50_000,
  contribution: 0,
  asset: 'relief',
  returnPct: 7,
  years: 20,
  nbpPct: TAX.defaultNbpPct,
  dividendPct: 0,
  saleMode: 'end',
  usedLimit: 0,
  indexationPct: 0,
  deductLoss: false,
}

export const LIMITS = {
  initial: { min: 0, max: 10_000_000, step: 1 },
  contribution: { min: 0, max: 1_000_000, step: 1 },
  returnPct: { min: RETURN_RANGE.min, max: RETURN_RANGE.max, step: 0.1 },
  years: { min: 1, max: 40, step: 1 },
  nbpPct: { min: 0, max: 10, step: 0.25 },
  dividendPct: { min: 0, max: 10, step: 0.1 },
  usedLimit: { min: 0, max: TAX.reliefLimit, step: 1000 },
  indexationPct: { min: 0, max: 10, step: 0.1 },
} as const

export type NumericKey = keyof typeof LIMITS

export function clampSetting(key: NumericKey, value: number): number {
  const { min, max } = LIMITS[key]
  const clamped = Math.min(max, Math.max(min, value))
  return key === 'years' ? Math.round(clamped) : Math.round(clamped * 100) / 100
}

const PARAMS: Record<NumericKey, string> = {
  initial: 'kwota',
  contribution: 'doplata',
  returnPct: 'zwrot',
  years: 'lata',
  nbpPct: 'nbp',
  dividendPct: 'dywidenda',
  usedLimit: 'limit',
  indexationPct: 'waloryzacja',
}
/** Wartości 1 i 0 zostają, żeby działały stare linki. */
const ASSET_PARAM: Record<Asset, string> = { relief: '1', savings: 'oszczednosci', foreign: '0' }
const ASSETS = Object.keys(ASSET_PARAM) as Asset[]
const NUMERIC_KEYS = Object.keys(PARAMS) as NumericKey[]

/**
 * Do adresu trafiają podstawowe ustawienia i te zaawansowane, które ktoś zmienił.
 * Stopa NBP jest zawsze, bo jej wartość domyślna będzie się zmieniać, a stary link ma dawać ten sam wynik.
 */
export function toQuery(s: Settings): string {
  const always: NumericKey[] = ['initial', 'returnPct', 'years', 'nbpPct']
  const query = new URLSearchParams()
  for (const key of NUMERIC_KEYS) {
    if (always.includes(key) || s[key] !== DEFAULTS[key]) query.set(PARAMS[key], String(s[key]))
  }
  query.set('ulga', ASSET_PARAM[s.asset])
  if (s.saleMode === 'yearly') query.set('sprzedaz', 'co-roku')
  if (s.deductLoss) query.set('odlicz', '1')
  return query.toString()
}

/** Błędne albo brakujące wartości zastępuje domyślnymi, a zbyt duże przycina. */
export function fromQuery(search: string): Settings {
  const query = new URLSearchParams(search)
  const s: Settings = { ...DEFAULTS }
  for (const key of NUMERIC_KEYS) {
    const raw = query.get(PARAMS[key])
    if (raw === null || raw.trim() === '') continue
    const value = Number(raw.replace(',', '.'))
    if (Number.isFinite(value)) s[key] = clampSetting(key, value)
  }
  s.asset = ASSETS.find((asset) => ASSET_PARAM[asset] === query.get('ulga')) ?? DEFAULTS.asset
  if (s.asset === 'savings') s.usedLimit = Math.min(s.usedLimit, baseLimit(s.asset))
  s.saleMode = query.get('sprzedaz') === 'co-roku' ? 'yearly' : 'end'
  s.deductLoss = query.get('odlicz') === '1'
  return s
}

const ADVANCED_NAMES = {
  nbpPct: 'stopa NBP',
  dividendPct: 'dywidenda',
  saleMode: 'sprzedaż co roku',
  usedLimit: 'wykorzystany limit',
  indexationPct: 'waloryzacja limitu',
  deductLoss: 'odliczenie straty',
} as const

/** Nazwy zaawansowanych ustawień innych niż domyślne. */
export function advancedChanges(s: Settings): string[] {
  const keys = Object.keys(ADVANCED_NAMES) as (keyof typeof ADVANCED_NAMES)[]
  return keys.filter((key) => s[key] !== DEFAULTS[key]).map((key) => ADVANCED_NAMES[key])
}

export interface Scenario {
  name: string
  settings: Settings
}

const scenario = (name: string, changes: Partial<Settings>): Scenario => ({
  name,
  settings: { ...DEFAULTS, ...changes },
})

export const SCENARIOS: Scenario[] = [
  scenario('50k w polskie akcje na 20 lat', {}),
  scenario('All-World na 30 lat', { initial: 100_000, asset: 'foreign', years: 30 }),
  scenario('Aktywny trading za granicą', {
    initial: 100_000,
    asset: 'foreign',
    returnPct: 10,
    years: 10,
    saleMode: 'yearly',
  }),
  scenario('Spółka dywidendowa', { initial: 100_000, returnPct: 8, dividendPct: 6, years: 15 }),
  // 50 000 × 0,903^9 ≈ 19 960 zł
  scenario('Strata 50k → 20k', { asset: 'foreign', returnPct: -9.7, years: 9, deductLoss: true }),
]

export function sameSettings(a: Settings, b: Settings): boolean {
  return (Object.keys(DEFAULTS) as (keyof Settings)[]).every((key) => a[key] === b[key])
}
