import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Comparison } from './components/Comparison'
import { Controls } from './components/Controls'
import { Footer } from './components/Footer'
import { GrowthChart } from './components/GrowthChart'
import { Header } from './components/Header'
import { HEAT_RETURNS, Heatmap } from './components/Heatmap'
import { Intro } from './components/Intro'
import { ResultColumns } from './components/ResultColumns'
import { SplitView } from './components/SplitView'
import { Threshold } from './components/Threshold'
import { Verdict, VerdictTitle } from './components/Verdict'
import { WhenItPays } from './components/WhenItPays'
import { HEAT_YEARS } from './config/app'
import { useSettings } from './hooks/useSettings'
import { SCENARIOS, sameSettings } from './lib/settings'
import { findZones, heatmap, optimalSplit, simulate } from './lib/simulate'
import { getVerdict } from './lib/verdict'

export function App() {
  const [settings, change] = useSettings()
  const simulation = useMemo(() => simulate(settings), [settings])
  const verdict = getVerdict(settings, simulation)

  // Cięższe widoki mogą odświeżyć się chwilę później, żeby suwak nie zwalniał.
  const deferred = useDeferredValue(settings)
  const zones = useMemo(() => findZones(deferred), [deferred])
  const cells = useMemo(() => heatmap(deferred, HEAT_RETURNS, HEAT_YEARS), [deferred])
  const split = useMemo(() => optimalSplit(deferred), [deferred])

  const hero = useRef<HTMLDivElement>(null)
  const [heroVisible, setHeroVisible] = useState(true)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setHeroVisible(entry.isIntersecting))
    observer.observe(hero.current!)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-8">
        <Header settings={settings} />
        <Intro />
      </div>

      <div className="mx-auto max-w-6xl sm:px-8">
        <div className="verdict px-4 py-8 sm:rounded-3xl sm:p-10" data-winner={verdict.winner}>
          <div ref={hero} className="flex items-end justify-between gap-10">
            <Verdict verdict={verdict} years={settings.years} />
            <ResultColumns simulation={simulation} />
          </div>
          <div className="mt-6 border-t border-ink/15 pt-5">
            <p id="scenarios" className="mb-3 text-[15px] text-muted">
              Zacznij od przykładu albo ustaw własne liczby niżej
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="scenarios">
              {SCENARIOS.map((scenario) => (
                <button
                  key={scenario.name}
                  type="button"
                  aria-pressed={sameSettings(settings, scenario.settings)}
                  onClick={() => change(scenario.settings)}
                  className="rounded-full border border-ink/25 px-4 py-2 text-[15px] hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-page"
                >
                  {scenario.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <main className="mx-auto grid max-w-6xl gap-14 px-4 pt-10 sm:px-8 sm:pt-14 lg:grid-cols-[352px_minmax(0,1fr)] lg:gap-14">
        <aside
          aria-label="Ustawienia"
          className="rounded-3xl border border-line bg-raised p-5 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:self-start lg:overflow-y-auto"
        >
          <Controls settings={settings} onChange={change} />
        </aside>
        <div className="min-w-0 space-y-20 lg:pt-6">
          <GrowthChart simulation={simulation} />
          <Comparison simulation={simulation} />
          <Threshold zones={zones} returnPct={settings.returnPct} />
          <Heatmap cells={cells} settings={settings} onPick={change} />
          <SplitView settings={deferred} split={split} />
        </div>
      </main>
      <WhenItPays />
      <Footer />

      {/* Werdykt zostaje na ekranie, gdy przewiniesz do suwaków. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-4 transition duration-200 ${
          heroVisible ? 'translate-y-4 opacity-0' : ''
        }`}
      >
        <p className="flex items-center gap-2.5 rounded-full bg-ink px-5 py-3 font-semibold text-page">
          {verdict.winner !== 'tie' && (
            <span className={`size-3 rounded-[3px] ${verdict.winner === 'oki' ? 'bg-oki' : 'bg-regular'}`} />
          )}
          <VerdictTitle verdict={verdict} />
        </p>
      </div>
    </>
  )
}
