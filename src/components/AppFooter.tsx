import { useMemo } from 'react'
import { useDashboard } from '../state/DashboardContext'
import { formatInteger } from '../lib/format'

const CREDIT_URL = 'https://www.youtube.com/user/codigofontetv'

export function AppFooter() {
  const { dataset } = useDashboard()

  const sources = useMemo(
    () => dataset.sources.map((source) => `${source.file} (${source.rows} linhas)`),
    [dataset.sources],
  )

  const languageCount = dataset.language?.series.length ?? 0
  const seniorityCount = dataset.seniority?.series.length ?? 0
  const contractCount = dataset.contract?.series.length ?? 0
  const completeStates = dataset.states.filter((state) => state.points.length === dataset.years.length).length
  const participants = dataset.years.reduce((sum, value) => sum + (dataset.slices.get(value)?.participants ?? 0), 0)

  return (
    <footer className="footer">
      <div>
        <div className="footer__title">Créditos dos dados</div>
        <p>
          Os dados iniciais que deram origem aos CSVs deste projeto foram coletados por{' '}
          <a className="footer__link" href={CREDIT_URL} target="_blank" rel="noopener noreferrer">
            Código Fonte TV
          </a>
          . Agradecemos a cada pessoa que respondeu às pesquisas e a quem tratou e organizou os arquivos.
        </p>
      </div>

      <div>
        <div className="footer__title">Fonte</div>
        <ul>
          {sources.map((source) => (
            <li key={source}>{source}</li>
          ))}
        </ul>
        <p style={{ marginTop: 10 }}>
          Arquivos lidos por <code>src/data/loadRawCsv.ts</code> e transformados em{' '}
          <code>src/lib/dataset.ts</code>.
        </p>
      </div>

      <div>
        <div className="footer__title">Derivação</div>
        <ul>
          <li>A média geral é a média dos estados ponderada pelos participantes de cada estado.</li>
          <li>Crescimento usa o primeiro e o último ano com registro; CAGR usa a razão anualizada.</li>
          <li>Ausência de dado é tratada como ausente, nunca como zero.</li>
        </ul>
      </div>

      <div>
        <div className="footer__title">Cobertura detectada</div>
        <ul>
          <li>
            {dataset.years.length} anos · {dataset.earliestYear}–{dataset.latestYear}
          </li>
          <li>{formatInteger(participants)} participantes somados nos blocos “Geral”</li>
          <li>
            {seniorityCount} senioridades · {contractCount} modalidades · {languageCount} linguagens
          </li>
          <li>
            {dataset.states.length} estados ({completeStates} com série completa)
          </li>
        </ul>
      </div>

      <div>
        <div className="footer__title">Paleta</div>
        <ul>
          <li>Gradiente contínuo azul escuro → azul claro para toda representação de magnitude.</li>
          <li>Variações da mesma paleta mantêm múltiplas séries distinguíveis.</li>
          <li>Variações negativas usam azul acinzentado, sem recorrer a vermelho ou verde.</li>
        </ul>
      </div>
    </footer>
  )
}