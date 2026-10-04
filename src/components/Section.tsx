import type { ReactNode } from 'react'

interface SectionProps {
  id: string
  index: string
  title: ReactNode
  description?: ReactNode
  tools?: ReactNode
  children: ReactNode
}

export function Section({ id, index, title, description, tools, children }: SectionProps) {
  return (
    <section className="section" id={id}>
      <header className="section__head">
        <div>
          <span className="section__index">{index}</span>
          <h2 className="section__title">{title}</h2>
          {description ? <p className="section__description">{description}</p> : null}
        </div>
        {tools ? <div className="section__tools">{tools}</div> : null}
      </header>
      {children}
    </section>
  )
}
