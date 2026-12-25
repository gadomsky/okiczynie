import { useEffect, useState } from 'react'
import { formatInteger, formatMoney, formatPercent, parseMoney, yearsUnit } from '../lib/format'
import { LIMITS, clampSetting, advancedChanges, type NumericKey } from '../lib/settings'
import { baseLimit, okiRateFromNbpPct, type Asset, type SaleMode, type Settings } from '../lib/simulate'
import { TAX } from '../config/tax'
import { Choice, SliderField } from './fields'
import { Hint } from './Hint'

const steps = (from: number, to: number, step: number) =>
  Array.from({ length: Math.round((to - from) / step) }, (_, i) => from + i * step)

const INITIAL_STOPS = [
  ...steps(0, 20_000, 1_000),
  ...steps(20_000, 200_000, 5_000),
  ...steps(200_000, 500_000, 10_000),
  ...steps(500_000, 2_000_000, 50_000),
  2_000_000,
]
const CONTRIBUTION_STOPS = [...steps(0, 20_000, 1_000), ...steps(20_000, 100_000, 5_000), 100_000]

const formatNumber = (value: number) => formatPercent(value, 2).slice(0, -1)

const GAINS_TAX = formatPercent(TAX.capitalGainsRate * 100)

interface Props {
  settings: Settings
  onChange: (changes: Partial<Settings>) => void
}

export function Controls({ settings, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const changed = advancedChanges(settings)
  const hasChanges = changed.length > 0
  // Scenariusz albo link nie może po cichu zmienić ukrytych ustawień.
  useEffect(() => {
    if (hasChanges) setOpen(true)
  }, [hasChanges])

  const field = (key: NumericKey) => ({
    ...LIMITS[key],
    value: settings[key],
    clamp: (value: number) => clampSetting(key, value),
    onChange: (value: number) => onChange({ [key]: value }),
  })
  const hasRelief = settings.asset !== 'foreign'
  const usedLimitMax = hasRelief ? baseLimit(settings.asset) : LIMITS.usedLimit.max
  const isSavings = settings.asset === 'savings'
  // Dla oszczędności wykorzystany limit znaczy co innego, więc stara kwota nie może zostać.
  const changeAsset = (asset: Asset) =>
    onChange(isSavings || asset === 'savings' ? { asset, usedLimit: 0 } : { asset })
  const money = { unit: 'zł', format: formatInteger, parse: parseMoney }
  const percent = { unit: '%', format: formatNumber }

  return (
    <form className="space-y-5" onSubmit={(event) => event.preventDefault()}>
      <SliderField label="Kwota początkowa" {...field('initial')} {...money} stops={INITIAL_STOPS} />
      <SliderField
        label="Dopłata roczna"
        hint={<Hint term="dopłata roczna">Wpłacasz ją na początku każdego roku, także pierwszego.</Hint>}
        {...field('contribution')}
        {...money}
        stops={CONTRIBUTION_STOPS}
      />
      <Choice<Asset>
        legend="Rodzaj inwestycji"
        hint={
          <Hint term="aktywa z ulgą">
            Ulga obejmuje akcje spółek z kapitałem zakładowym w złotych, obligacje w złotych oraz ETF-y
            i fundusze, które mają co najmniej {formatPercent(TAX.reliefMinQualifiedPct)} takich aktywów.
            Obligacje oszczędnościowe i lokaty w złotych mają niższy limit, który jest częścią łącznych{' '}
            {formatMoney(TAX.reliefLimit)}.
          </Hint>
        }
        value={settings.asset}
        options={[
          {
            value: 'relief',
            label: 'Polskie akcje i wybrane ETF-y',
            detail: `Z ulgą: ${formatMoney(TAX.reliefLimit)} bez podatku`,
          },
          {
            value: 'savings',
            label: 'Obligacje oszczędnościowe i lokaty',
            detail: `Z ulgą: ${formatMoney(TAX.savingsLimit)} bez podatku`,
          },
          {
            value: 'foreign',
            label: 'All-World i zagraniczne akcje',
            detail: 'Bez ulgi: podatek od całej wartości',
          },
        ]}
        onChange={changeAsset}
      />
      <SliderField
        label="Średni zwrot roczny"
        hint={
          <Hint term="średni zwrot roczny">
            O ile rośnie inwestycja w ciągu roku, razem z dywidendami i przed podatkiem.
          </Hint>
        }
        {...field('returnPct')}
        {...percent}
        allowNegative
      />
      <SliderField label="Czas inwestycji" {...field('years')} unit={yearsUnit(settings.years)} format={String} />

      <div className="border-t border-line pt-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="advanced"
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-between py-2 text-[15px] font-semibold"
        >
          Zaawansowane
          <svg
            viewBox="0 0 12 12"
            aria-hidden="true"
            className={`size-3 transition-transform ${open ? 'rotate-180' : ''}`}
          >
            <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
        {!open && hasChanges && (
          <p className="pb-1 text-sm text-muted">Zmienione: {changed.join(', ')}</p>
        )}
        <div id="advanced" hidden={!open} className="space-y-5 pt-3">
          <SliderField
            label={`Stopa NBP od ${TAX.okiStartYear + 1}`}
            hint={
              <Hint term="stopa NBP">
                Stopa referencyjna to główna stopa procentowa w Polsce. Od{' '}
                {TAX.okiStartYear + 1} stawka OKI to {formatPercent(TAX.okiNbpSharePct)} tej
                stopy z 31 października poprzedniego roku, nie mniej niż{' '}
                {formatPercent(TAX.okiMinRatePct)}.
              </Hint>
            }
            note={
              <>
                Stawka OKI: <strong className="text-ink">{formatPercent(okiRateFromNbpPct(settings.nbpPct), 2)}</strong>
                . W {TAX.okiStartYear} zawsze {formatPercent(TAX.okiFirstYearRatePct, 2)}.
              </>
            }
            {...field('nbpPct')}
            {...percent}
          />
          <SliderField
            label="Stopa dywidendy"
            hint={
              <Hint term="stopa dywidendy">
                Część zwrotu, którą spółka wypłaca w gotówce. Na zwykłym koncie od razu tracisz z niej{' '}
                {GAINS_TAX}, a resztę inwestujesz dalej.
              </Hint>
            }
            {...field('dividendPct')}
            {...percent}
          />
          <Choice<SaleMode>
            legend="Moment sprzedaży"
            hint={
              <Hint term="moment sprzedaży">
                Na zwykłym koncie podatek od zysku płacisz przy sprzedaży. Im później sprzedasz, tym
                dłużej te pieniądze pracują. Dla lokat wybierz „Co roku”, bo podatek od odsetek płacisz na bieżąco.
              </Hint>
            }
            value={settings.saleMode}
            options={[
              { value: 'end', label: 'Na koniec' },
              { value: 'yearly', label: 'Co roku' },
            ]}
            onChange={(saleMode) => onChange({ saleMode })}
          />
          <SliderField
            label="Wykorzystany limit"
            hint={
              <Hint term="wykorzystany limit">
                {isSavings ? (
                  <>
                    Limit {formatMoney(TAX.savingsLimit)} jest jeden na osobę. Wpisz wartość innych
                    oszczędności w OKI. Jeśli masz tam też akcje z ulgą za ponad{' '}
                    {formatMoney(TAX.reliefLimit - TAX.savingsLimit)}, dodaj nadwyżkę.
                  </>
                ) : (
                  <>
                    Limit {formatMoney(TAX.reliefLimit)} jest jeden na osobę. Jeśli masz już w OKI inne
                    aktywa z ulgą, wpisz ich wartość.
                  </>
                )}
              </Hint>
            }
            note={hasRelief ? undefined : 'Limit nie dotyczy aktywów bez ulgi.'}
            disabled={!hasRelief}
            {...field('usedLimit')}
            max={usedLimitMax}
            clamp={(value) => Math.min(clampSetting('usedLimit', value), usedLimitMax)}
            {...money}
          />
          <SliderField
            label="Waloryzacja limitu"
            hint={
              <Hint term="waloryzacja limitu">
                Od {TAX.limitIndexationStartYear} waloryzacja podnosi limit, żeby nadążał za cenami. Tu wpisujesz, o ile procent rocznie.
              </Hint>
            }
            disabled={!hasRelief}
            {...field('indexationPct')}
            {...percent}
          />
          <label className="flex items-start gap-3 text-[15px] leading-snug">
            <input
              type="checkbox"
              checked={settings.deductLoss}
              onChange={(event) => onChange({ deductLoss: event.target.checked })}
              className="mt-0.5 size-5 shrink-0 accent-(--c-ink)"
            />
            <span>
              Mam inne zyski, od których odliczę stratę
              <span className="block text-sm text-muted">
                Do zwykłego konta doliczamy {GAINS_TAX} straty. W OKI straty nie odliczysz.
              </span>
            </span>
          </label>
        </div>
      </div>
    </form>
  )
}
