import type { ReactNode } from 'react'
import { AnimatedNumber } from './AnimatedNumber'

export type KpiTone = 'peak' | 'growth' | 'decline' | 'neutral'

interface KpiCardProps {
  label: string
  value: number | null
  format: (value: number) => string
  caption?: ReactNode
  delta?: { value: number; label: string } | null
  tone?: KpiTone
  index?: number
  compactValue?: boolean
  footer?: ReactNode
}

export function KpiCard({
  label,
  value,
  format,
  caption,
  delta,
  tone = 'neutral',
  index = 0,
  compactValue = false,
  footer,
}: KpiCardProps) {
  const direction = delta ? (delta.value > 0.05 ? 'up' : delta.value < -0.05 ? 'down' : 'flat') : 'flat'
  const arrow = direction === 'up' ? '▲' : direction === 'down' ? '▼' : '■'

  return (
    <article
      className={`kpi kpi--${tone}`}
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
    >
      <span className="kpi__label">{label}</span>
      <span className={`kpi__value num${compactValue ? ' kpi__value--sm' : ''}`}>
        <AnimatedNumber value={value ?? 0} format={value === null ? () => '—' : format} />
      </span>
      {caption ? <p className="kpi__caption">{caption}</p> : null}
      <div className="kpi__foot">
        {delta ? (
          <span className={`kpi__delta kpi__delta--${direction}`}>
            <span aria-hidden="true">{arrow}</span>
            {delta.label}
          </span>
        ) : null}
        {footer}
      </div>
    </article>
  )
}
