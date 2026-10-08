import { useEffect, useState } from 'react'

const SECTIONS = [
  { id: 'sobre', label: 'Sobre' },
  { id: 'overview', label: 'Overview' },
  { id: 'evolution', label: 'Evolução' },
  { id: 'estados', label: 'Estados' },
  { id: 'insights', label: 'Insights' },
]

export function AppHeader() {
  const [active, setActive] = useState('sobre')

  useEffect(() => {
    const elements = SECTIONS.map((section) => document.getElementById(section.id)).filter(
      (element): element is HTMLElement => Boolean(element),
    )
    if (!elements.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible?.target.id) setActive(visible.target.id)
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: [0, 0.25, 0.5, 1] },
    )

    elements.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [])

  return (
    <header className="app-header">
      <a className="brand" href="#sobre">
        <span className="brand__mark" aria-hidden="true">
          ◧
        </span>
        <span>
          <span className="brand__title">Tech Salary Insights</span>
          <br />
          <span className="brand__subtitle">Brasil · 2021–2026</span>
        </span>
      </a>
      <nav className="app-nav" aria-label="Seções do dashboard">
        {SECTIONS.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className={`app-nav__link${active === section.id ? ' app-nav__link--active' : ''}`}
          >
            {section.label}
          </a>
        ))}
        <a
          className="app-nav__link"
          href="https://github.com/anderson-pixel/Tech-Salary-Insights/tree/main"
          target="_blank"
          rel="noopener noreferrer"
        >
          Github
        </a>
      </nav>
    </header>
  )
}
