import { describe, expect, it } from 'vitest'
import { DEFAULTS } from './settings'
import {
  availableLimit,
  findZones,
  heatmap,
  okiRateFromNbpPct,
  okiRatePct,
  optimalSplit,
  simulate,
  type Settings,
} from './simulate'

const make = (changes: Partial<Settings> = {}): Settings => ({
  ...DEFAULTS,
  // 4,5% daje stałą stawkę 0,85%, jak w tabeli kontrolnej
  nbpPct: 4.5,
  ...changes,
})
const within1 = (actual: number, expected: number) =>
  expect(Math.abs(actual - expected), `${actual} zamiast ${expected}`).toBeLessThanOrEqual(1)

describe('tabela kontrolna (0,85%, limit 100k)', () => {
  it.each([
    [50_000, 7, 20, true, 189_419, 166_222],
    [50_000, -5, 5, true, 38_689, 38_689],
    [200_000, 7, 20, true, 687_813, 664_889],
    [200_000, 0, 20, true, 184_305, 200_000],
    [200_000, 7, 20, false, 656_138, 664_889],
  ])('kwota %i, zwrot %i, lata %i, ulga %s: OKI %i, zwykłe %i', (initial, returnPct, years, relief, oki, regular) => {
    const { final } = simulate(make({ initial, returnPct, years, asset: relief ? 'relief' : 'foreign' }))
    within1(final.oki, oki)
    within1(final.regular, regular)
  })
})

describe('stawka OKI', () => {
  it.each([
    [4.5, 0.85],
    [4, 0.76],
    [5.75, 1.09],
    [10, 1.9],
    [0.5, 0.1],
    [0, 0.1],
  ])('NBP %f daje stawkę %f', (nbp, rate) => expect(okiRateFromNbpPct(nbp)).toBe(rate))

  it('w 2027 nie zależy od NBP', () => {
    expect(okiRatePct(2027, 10)).toBe(0.85)
    expect(okiRatePct(2028, 10)).toBe(1.9)
  })
})

describe('limit', () => {
  const base = { asset: 'relief' as const, usedLimit: 0, indexationPct: 10 }
  it('jest waloryzowany dopiero od 2030', () => {
    expect(availableLimit(2029, base)).toBe(100_000)
    expect(availableLimit(2030, base)).toBeCloseTo(110_000)
    expect(availableLimit(2031, base)).toBeCloseTo(121_000)
  })
  it('zmniejsza go część już wykorzystana', () => {
    expect(availableLimit(2027, { ...base, usedLimit: 40_000 })).toBe(60_000)
    expect(availableLimit(2027, { ...base, usedLimit: 100_000 })).toBe(0)
  })
  it('nie dotyczy aktywów bez ulgi', () => {
    expect(availableLimit(2035, { ...base, asset: 'foreign' })).toBe(0)
  })
  it('po każdej waloryzacji zaokrągla w dół do 100 zł', () => {
    const s = { ...base, indexationPct: 2.55 }
    expect(availableLimit(2030, s)).toBe(102_500)
    expect(availableLimit(2031, s)).toBe(105_100)
    expect(availableLimit(2030, { ...s, asset: 'savings' })).toBe(25_600)
  })
  it('nie gubi 100 zł przez błąd zmiennego przecinka', () => {
    for (let pct = 0; pct <= 10; pct += 0.1) {
      const indexationPct = Math.round(pct * 10) / 10
      expect(availableLimit(2030, { ...base, indexationPct })).toBe(100_000 + Math.round(indexationPct * 10) * 100)
    }
  })
  it('dla oszczędności wynosi 25 000 zł', () => {
    expect(availableLimit(2027, { ...base, asset: 'savings' })).toBe(25_000)
    expect(availableLimit(2027, { ...base, asset: 'savings', usedLimit: 10_000 })).toBe(15_000)
  })
  it('przykłady Ministerstwa Finansów na 2027', () => {
    const tax = (changes: Partial<Settings>) => simulate(make({ years: 1, returnPct: 0, ...changes })).final.okiTax
    expect(tax({ asset: 'savings', initial: 25_000 })).toBe(0)
    expect(tax({ asset: 'savings', initial: 26_000 })).toBeCloseTo(8.5)
    expect(tax({ initial: 120_000, returnPct: -100 / 6 })).toBeCloseTo(85)
  })
  it('w pełni wykorzystany działa jak brak ulgi', () => {
    const used = simulate(make({ usedLimit: 100_000 })).final.oki
    expect(used).toBeCloseTo(simulate(make({ asset: 'foreign' })).final.oki)
  })
})

describe('zwykłe konto', () => {
  it('dywidenda: 19% od razu, reszta podnosi koszt nabycia', () => {
    const { final } = simulate(make({ initial: 100_000, returnPct: 8, dividendPct: 5, years: 1 }))
    // 3 000 wzrostu ceny i 5 000 dywidendy, od obu 19%
    expect(final.regular).toBeCloseTo(100_000 + 8_000 * 0.81)
    expect(final.regularTax).toBeCloseTo(8_000 * 0.19)
  })
  it('dywidenda przez dwa lata', () => {
    const { final } = simulate(make({ initial: 100_000, returnPct: 8, dividendPct: 5, years: 2 }))
    const value1 = 103_000 + 4_050
    const net2 = value1 * 0.05 * 0.81
    const value2 = value1 * 1.03 + net2
    const cost = 104_050 + net2
    expect(final.regular).toBeCloseTo(value2 - 0.19 * (value2 - cost))
  })
  it('dywidenda wypłacana przy stracie też jest opodatkowana', () => {
    const { final } = simulate(make({ returnPct: 0, dividendPct: 5, years: 1 }))
    expect(final.regularTax).toBeCloseTo(50_000 * 0.05 * 0.19)
  })
  it('coroczna sprzedaż to procent składany po podatku', () => {
    const { final } = simulate(make({ returnPct: 10, years: 10, saleMode: 'yearly' }))
    expect(final.regular).toBeCloseTo(50_000 * 1.081 ** 10)
  })
  it('odliczenie straty dodaje 19% straty', () => {
    const plain = simulate(make({ returnPct: -5, years: 5 })).final
    const deducted = simulate(make({ returnPct: -5, years: 5, deductLoss: true })).final
    expect(deducted.regular - plain.regular).toBeCloseTo(0.19 * (50_000 - plain.regular))
    expect(deducted.regularTax).toBeLessThan(0)
  })
  it('odliczenie nic nie zmienia przy zysku', () => {
    expect(simulate(make({ deductLoss: true }))).toEqual(simulate(make()))
  })
})

describe('dopłaty', () => {
  it('wchodzą na początku każdego roku', () => {
    const { final } = simulate(make({ initial: 10_000, contribution: 1_000, returnPct: 10, years: 2 }))
    const value = (11_000 * 1.1 + 1_000) * 1.1
    expect(final.contributed).toBe(12_000)
    expect(final.oki).toBeCloseTo(value)
    expect(final.regular).toBeCloseTo(value - 0.19 * (value - 12_000))
  })
})

describe('przebieg w czasie', () => {
  it('punkt roku n równa się symulacji na n lat', () => {
    for (const saleMode of ['end', 'yearly'] as const) {
      const s = make({ contribution: 5_000, dividendPct: 2, saleMode, years: 30, indexationPct: 3 })
      const long = simulate(s)
      const short = simulate({ ...s, years: 12 })
      expect(long.points[12]).toEqual(short.final)
    }
  })
  it('znajduje przecięcie', () => {
    const { crossovers, points } = simulate(make({ initial: 200_000, asset: 'foreign' }))
    expect(crossovers).toHaveLength(1)
    const before = points[Math.floor(crossovers[0].year)]
    const after = points[Math.ceil(crossovers[0].year)]
    expect((before.oki - before.regular) * (after.oki - after.regular)).toBeLessThan(0)
  })
  it('nie zgłasza przecięcia, gdy konta zaczynają od remisu', () => {
    expect(simulate(make()).crossovers).toHaveLength(0)
  })
})

describe('próg opłacalności', () => {
  const diffAt = (s: Settings, returnPct: number) => simulate({ ...s, returnPct }).difference

  it('jeden próg: różnica w nim wynosi zero', () => {
    const s = make({ initial: 200_000, years: 5 })
    const zones = findZones(s)
    expect(zones.map((z) => z.winner)).toEqual(['regular', 'oki'])
    expect(Math.abs(diffAt(s, zones[1].from))).toBeLessThan(0.1)
  })
  it('remis do zera, potem OKI', () => {
    const zones = findZones(make({ years: 5 }))
    expect(zones.map((z) => z.winner)).toEqual(['tie', 'oki'])
    expect(zones[1].from).toBeCloseTo(0, 3)
  })
  it('brak progu', () => {
    const zones = findZones(make({ initial: 1_000_000, asset: 'foreign', years: 40, nbpPct: 10 }))
    expect(zones).toEqual([{ from: -10, to: 20, winner: 'regular' }])
  })
  it('kilka przecięć', () => {
    const s = make({ initial: 120_000, years: 33 })
    const zones = findZones(s)
    expect(zones.map((z) => z.winner)).toEqual(['regular', 'oki', 'regular'])
    for (const zone of zones) {
      expect(Math.sign(diffAt(s, (zone.from + zone.to) / 2))).toBe(zone.winner === 'oki' ? 1 : -1)
    }
  })
  it('strefy pokrywają cały zakres bez dziur', () => {
    const zones = findZones(make({ initial: 120_000, years: 33 }))
    expect(zones[0].from).toBe(-10)
    expect(zones.at(-1)!.to).toBe(20)
    zones.slice(1).forEach((zone, i) => expect(zone.from).toBe(zones[i].to))
  })
})

describe('mapa ciepła', () => {
  it('zgadza się z pojedynczymi symulacjami', () => {
    const s = make({ initial: 200_000, contribution: 1_000 })
    for (const row of heatmap(s, [-4, 7], [1, 25])) {
      for (const cell of row) {
        const single = simulate({ ...s, returnPct: cell.returnPct, years: cell.years })
        expect(cell.difference).toBeCloseTo(single.difference, 6)
      }
    }
  })
})

describe('optymalny podział', () => {
  const totalFor = (s: Settings, a: number, b: number) =>
    simulate({ ...s, initial: a, contribution: b }).final.oki +
    simulate({ ...s, initial: s.initial - a, contribution: s.contribution - b }).final.regular

  it.each([
    make({ initial: 200_000 }),
    make({ initial: 200_000, returnPct: 0 }),
    make({ initial: 300_000, contribution: 20_000, returnPct: 5 }),
    make({ initial: 50_000, contribution: 30_000, dividendPct: 3 }),
    make({ initial: 0, contribution: 30_000, years: 35 }),
    make({ initial: 150_000, returnPct: -6, deductLoss: true }),
  ])('żaden podział z siatki nie jest lepszy (%#)', (s) => {
    const split = optimalSplit(s)
    expect(split.okiInitial + split.regularInitial).toBeCloseTo(s.initial)
    expect(split.result).toBeCloseTo(totalFor(s, split.okiInitial, split.okiContribution), 4)
    for (let i = 0; i <= 40; i++) {
      for (let j = 0; j <= 40; j++) {
        const candidate = totalFor(s, (s.initial * i) / 40, (s.contribution * j) / 40)
        expect(split.result).toBeGreaterThanOrEqual(candidate - 1)
      }
    }
  })
  it('200k bez wzrostu: w OKI dokładnie limit', () => {
    const split = optimalSplit(make({ initial: 200_000, returnPct: 0 }))
    expect(split.result).toBeCloseTo(200_000, 0)
    expect(split.okiInitial).toBeLessThanOrEqual(100_001)
  })
  it('rozpoznaje, że podział nie ma znaczenia', () => {
    expect(optimalSplit(make({ returnPct: -5, years: 5 })).indifferent).toBe(true)
  })
})
