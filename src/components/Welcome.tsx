interface WelcomeProps {
  onStart: () => void
}

export function Welcome({ onStart }: WelcomeProps) {
  return (
    <div className="welcome">
      <div className="welcome__inner">
        <p className="welcome__creator">Criador do projeto · Anderson Pereira</p>
        <p className="welcome__intro">
          Dashboard interativo que analisa salários na área de programação no Brasil, analisando os salários de vários
          estados/ferramentas pelo período de 2021 a 2026.
        </p>
        <button className="welcome__button" type="button" onClick={onStart}>
          começar
        </button>
      </div>
      <div className="welcome__waves" aria-hidden="true">
        <svg
          className="welcome__wave"
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M0,96 C120,144 240,48 360,96 C480,144 600,48 720,96 C840,144 960,48 1080,96 C1200,144 1320,48 1440,96 L1440,160 L0,160 Z"
          />
        </svg>
      </div>
    </div>
  )
}