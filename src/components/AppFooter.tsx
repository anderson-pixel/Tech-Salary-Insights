const CREDIT_URL = 'https://www.youtube.com/user/codigofontetv'

export function AppFooter() {
  return (
    <footer className="footer">
      <div>
        <div className="footer__title">Créditos dos dados</div>
        <p>
          Os dados iniciais que deram origem aos CSVs deste projeto foram coletados por{' '}
          <a className="footer__link" href={CREDIT_URL} target="_blank" rel="noopener noreferrer">
            Código Fonte TV
          </a>
          .
        </p>
      </div>
    </footer>
  )
}
