import { formatMoney } from '../lib/format'
import type { Settings, Split } from '../lib/simulate'
import { describeSplit } from '../lib/verdict'
import { Section, Swatch } from './Section'

function SplitBar({ label, oki, regular }: { label: string; oki: number; regular: number }) {
  const share = (oki / (oki + regular)) * 100
  return (
    <div>
      <p className="mb-2 text-[15px] text-muted">{label}</p>
      <div aria-hidden="true" className="flex h-8 gap-0.5 overflow-hidden rounded-[4px]">
        {oki >= 0.5 && <div className="glide bg-oki" style={{ width: `${share}%` }} />}
        {regular >= 0.5 && <div className="glide bg-regular" style={{ width: `${100 - share}%` }} />}
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-x-6 gap-y-1">
        <span className="flex items-center gap-2">
          <Swatch account="oki" /> OKI: <strong className="font-semibold">{formatMoney(oki)}</strong>
        </span>
        <span className="flex items-center gap-2">
          <Swatch account="regular" /> Zwykłe: <strong className="font-semibold">{formatMoney(regular)}</strong>
        </span>
      </div>
    </div>
  )
}

export function SplitView({ settings, split }: { settings: Settings; split: Split }) {
  const { title, detail } = describeSplit(settings, split)
  return (
    <Section title={title} lead={detail}>
      {!split.indifferent && (
        <div className="space-y-6">
          {settings.initial > 0 && (
            <SplitBar label="Kwota początkowa" oki={split.okiInitial} regular={split.regularInitial} />
          )}
          {settings.contribution > 0 && (
            <SplitBar label="Każda dopłata" oki={split.okiContribution} regular={split.regularContribution} />
          )}
          <p>
            Razem na rękę: <strong className="font-semibold">{formatMoney(split.result)}</strong>
          </p>
        </div>
      )}
    </Section>
  )
}
