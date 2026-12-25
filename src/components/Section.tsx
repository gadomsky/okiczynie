import { useId, type ReactNode } from 'react'

interface Props {
  title: ReactNode
  hint?: ReactNode
  lead?: ReactNode
  children: ReactNode
}

export function Section({ title, hint, lead, children }: Props) {
  const id = useId()
  return (
    <section aria-labelledby={id}>
      <h2 className="text-2xl leading-tight font-semibold tracking-[-0.015em] sm:text-[1.75rem]">
        <span id={id}>{title}</span>
        {hint}
      </h2>
      {lead && <p className="mt-2 max-w-[60ch] text-muted">{lead}</p>}
      <div className="mt-6">{children}</div>
    </section>
  )
}

export function Swatch({ account }: { account: 'oki' | 'regular' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-3 shrink-0 rounded-[3px] ${account === 'oki' ? 'bg-oki' : 'bg-regular'}`}
    />
  )
}
