import { useEffect, useState } from 'react'
import { useAnimatedNumber } from '../hooks/useMotion'
import { formatAfterYears, formatMoney } from '../lib/format'
import type { Verdict as VerdictData } from '../lib/verdict'

const TITLE = { oki: 'OKI wygrywa o', regular: 'Zwykłe konto wygrywa o', tie: 'Praktycznie remis' }

export const verdictText = ({ winner, amount }: VerdictData) =>
  winner === 'tie' ? TITLE.tie : `${TITLE[winner]} ${formatMoney(amount)}`

export function VerdictTitle({ verdict }: { verdict: VerdictData }) {
  const amount = useAnimatedNumber(verdict.amount)
  return <>{verdictText({ ...verdict, amount })}</>
}

export function Verdict({ verdict, years }: { verdict: VerdictData; years: number }) {
  // Czytnik ekranu dostaje wynik dopiero po zatrzymaniu suwaka.
  const message = `${verdictText(verdict)}. ${verdict.reason}`
  const [announced, setAnnounced] = useState(message)
  useEffect(() => {
    const timer = setTimeout(() => setAnnounced(message), 700)
    return () => clearTimeout(timer)
  }, [message])

  return (
    <div>
      <p className="sr-only" role="status">
        {announced}
      </p>
      <p className="text-muted">Na rękę {formatAfterYears(years)}</p>
      <h2 className="mt-1 text-[clamp(2.1rem,5.4vw,4rem)] leading-[1.04] font-bold tracking-[-0.03em]">
        <VerdictTitle verdict={verdict} />
      </h2>
      <p className="mt-4 min-h-[3lh] max-w-[52ch] text-lg leading-snug text-pretty sm:min-h-[2lh] ">
        {verdict.reason}
      </p>
    </div>
  )
}
