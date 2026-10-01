import type { ReactNode } from 'react'

interface PanelProps {
  title?: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  note?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}

export function Panel({ title, subtitle, actions, note, children, className = '', bodyClassName = '' }: PanelProps) {
  return (
    <div className={`panel ${className}`}>
      {title || actions ? (
        <div className="panel__head">
          <div>
            {title ? <h3 className="panel__title">{title}</h3> : null}
            {subtitle ? <p className="panel__subtitle">{subtitle}</p> : null}
          </div>
          {actions ? <div className="section__tools">{actions}</div> : null}
        </div>
      ) : null}
      <div className={bodyClassName}>{children}</div>
      {note ? <p className="panel__note">{note}</p> : null}
    </div>
  )
}
