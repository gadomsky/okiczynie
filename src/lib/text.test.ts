import { describe, expect, it } from 'vitest'
import { formatMoney, formatPercent, formatYears, parseMoney, parseNumber, yearsUnit } from './format'
import { DEFAULTS, SCENARIOS, advancedChanges, fromQuery, toQuery } from './settings'
import { findZones, optimalSplit, simulate, type Settings } from './simulate'
import { describeCrossovers, describeSplit, describeZones, getVerdict } from './verdict'

const plain = (text: string) => text.replace(/\u00a0/g, ' ')
const make = (changes: Partial<Settings>): Settings => ({
  ...DEFAULTS,
  // Stawka OKI 0,85% co roku, niezależnie od wartości domyślnej
  nbpPct: 4.5,
  ...changes,
})

describe('format', () => {
  it('kwoty po polsku', () => {
    expect(plain(formatMoney(189_419.4))).toBe('189 419 zł')
    expect(plain(formatMoney(1_234))).toBe('1 234 zł')
    expect(plain(formatMoney(-5_700))).toBe('−5 700 zł')
    expect(plain(formatMoney(-0.2))).toBe('0 zł')
  })
  it('procenty i lata', () => {
    expect(formatPercent(7.25, 2)).toBe('7,25%')
    expect(formatPercent(-0.01)).toBe('0%')
    expect([1, 3, 5, 12, 22, 40].map((n) => plain(formatYears(n)))).toEqual([
      '1 rok', '3 lata', '5 lat', '12 lat', '22 lata', '40 lat',
    ])
  })
  it('czyta liczby wpisane ręcznie', () => {
    expect(parseNumber('7.125')).toBe(7.125)
    expect(parseNumber('−7,5%')).toBe(-7.5)
    expect(parseNumber('abc')).toBeNull()
    expect(parseNumber('')).toBeNull()
    expect(parseNumber('-')).toBeNull()
  })
})

describe('kwoty wpisane ręcznie', () => {
  it.each([
    ['50 000 zł', 50_000],
    ['50.000', 50_000],
    ['1.250.000', 1_250_000],
    ['50.000,50', 50_000.5],
    ['1000,50', 1_000.5],
    ['1000.50', 1_000.5],
    ['50k', 50_000],
    ['50 tys.', 50_000],
    ['1,5 mln zł', 1_500_000],
    ['', null],
    ['k', null],
    ['50x', null],
  ])('„%s”', (text, value) => expect(parseMoney(text)).toBe(value))
})

describe('adres URL', () => {
  it('odtwarza każdy scenariusz', () => {
    for (const { settings } of SCENARIOS) expect(fromQuery(toQuery(settings))).toEqual(settings)
  })
  it('odtwarza wszystkie ustawienia zaawansowane', () => {
    const s: Settings = {
      initial: 123_456, contribution: 7_000, asset: 'foreign', returnPct: -3.4, years: 33, nbpPct: 2.75,
      dividendPct: 1.5, saleMode: 'yearly', usedLimit: 40_000, indexationPct: 2.5, deductLoss: true,
    }
    expect(fromQuery(toQuery(s))).toEqual(s)
  })
  it('radzi sobie z błędnymi danymi', () => {
    expect(fromQuery('?kwota=abc&zwrot=999&lata=0')).toEqual({ ...DEFAULTS, returnPct: 20, years: 1 })
  })
  it('zapisuje rodzaj inwestycji i czyta stare linki', () => {
    const savings: Settings = { ...DEFAULTS, asset: 'savings', usedLimit: 5_000 }
    expect(fromQuery(toQuery(savings))).toEqual(savings)
    expect(fromQuery('?ulga=1').asset).toBe('relief')
    expect(fromQuery('?ulga=0').asset).toBe('foreign')
    expect(fromQuery('?ulga=xyz').asset).toBe('relief')
    expect(fromQuery('?ulga=oszczednosci&limit=90000').usedLimit).toBe(25_000)
  })
  it('zawsze zapisuje stopę NBP', () => {
    expect(toQuery(DEFAULTS)).toContain('nbp=')
  })
})

describe('werdykt', () => {
  const verdict = (s: Settings) => getVerdict(s, simulate(s))
  it('OKI wygrywa o 23 197 zł', () => {
    const v = verdict(make({}))
    expect(v.winner).toBe('oki')
    expect(plain(formatMoney(v.amount))).toBe('23 197 zł')
  })
  it('różnica poniżej 1% to remis', () => {
    const s = make({ initial: 200_000, asset: 'foreign', years: 17 })
    expect(Math.abs(simulate(s).relativeDifference)).toBeLessThan(0.01)
    expect(verdict(s).winner).toBe('tie')
  })
  it('strata z odliczeniem: zwykłe konto', () => {
    const v = verdict(SCENARIOS[4].settings)
    expect(v.winner).toBe('regular')
    expect(v.reason).toContain('odliczysz stratę')
  })
})

describe('przypadki brzegowe w tekstach', () => {
  const reason = (s: Settings) => plain(getVerdict(s, simulate(s)).reason)

  it('OKI wygrywa mimo wyższej sumy podatków', () => {
    const s = make({
      initial: 194_681, contribution: 260, years: 34, nbpPct: 8.38, saleMode: 'yearly', deductLoss: true,
    })
    const { final, difference } = simulate(s)
    expect(difference).toBeGreaterThan(0)
    expect(final.okiTax).toBeGreaterThan(final.regularTax)
    expect(reason(s)).toContain('moment, w którym płacisz')
  })
  it('przy groszach nie ogłasza wygranej o 0 zł ani braku zysku', () => {
    const s = make({ initial: 2, years: 1 })
    expect(getVerdict(s, simulate(s)).winner).toBe('tie')
    expect(reason(make({ initial: 4.68, returnPct: 1.04, asset: 'foreign' }))).not.toContain('Nie ma zysku')
  })
  it('podział z zyskiem poniżej 1% nie jest rekomendacją', () => {
    const s = make({ initial: 9_600_000, returnPct: 2.2, years: 3, dividendPct: 4.4 })
    const split = optimalSplit(s)
    expect(split.gain).toBeGreaterThan(0)
    expect(describeSplit(s, split).title).toBe('Podział prawie nic nie da')
  })
  it('podział z wyraźnym zyskiem jest rekomendacją', () => {
    const s = make({ initial: 200_000, years: 35 })
    expect(describeSplit(s, optimalSplit(s)).title).toMatch(/^Podziel i zyskaj/)
  })
  it('pokrywające się linie', () => {
    expect(describeCrossovers(simulate(make({ returnPct: -5, years: 5 })))).toContain('pokrywają')
    expect(describeCrossovers(simulate(DEFAULTS))).toContain('nie przecinają')
  })
  it('odmiana lat', () => {
    expect([1, 3, 13, 24, 30].map(yearsUnit)).toEqual(['rok', 'lata', 'lat', 'lata', 'lat'])
  })
  it('nazywa zmienione ustawienia zaawansowane', () => {
    expect(advancedChanges(DEFAULTS)).toEqual([])
    expect(advancedChanges(SCENARIOS[4].settings)).toEqual(['odliczenie straty'])
  })
})

describe('opis progu', () => {
  const title = (changes: Partial<Settings>) => describeZones(findZones(make(changes))).title
  it('jeden, brak i kilka', () => {
    expect(title({ initial: 200_000, years: 5 })).toMatch(/^OKI wygrywa od [\d,]+% rocznie$/)
    expect(title({ initial: 1e6, asset: 'foreign', years: 40, nbpPct: 10 })).toBe('OKI nie wygrywa przy żadnym zwrocie')
    expect(title({ initial: 120_000, years: 33 })).toMatch(/^OKI wygrywa między .+ a .+ rocznie$/)
    // Remis, potem zwykłe konto, potem OKI aż do końca zakresu
    expect(title({ initial: 102_000, years: 25 })).toBe('OKI wygrywa od 0,2% rocznie')
    expect(title({ years: 5 })).toBe('OKI wygrywa powyżej 0% rocznie')
  })
})
