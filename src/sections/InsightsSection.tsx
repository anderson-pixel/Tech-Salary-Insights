import { Section } from '../components/Section'

const INSIGHTS = [
  {
    headline: 'O Salário quase dobrou, mas não de forma constante',
    detail:
      'A média salarial quase dobrou (+99,6%, CAGR de 14,8%), saltando de R$ 5.420 para R$ 10.816. O maior salto aconteceu logo no início, com +38,4% em 2022, seguido por três anos de avanço bem mais contido (+10,0%, +5,4% e +9,9%) e uma retomada de +13,2% em 2026.',
  },
  {
    headline: '2. A maior senioridade cresceu mais.',
    detail:
      'Techlead é a senioridade que mais valorizou: +120,6%, indo de R$ 8.745 pra R$ 19.290 na comparação do dashboard. Em 2026 esse grupo chega a R$ 20.602, quase o dobro da média geral. Isso sugere que a distância entre as senioridades está aumentando.',
  },
  {
    headline: 'A diferença salarial entre os estados diminuiu',
    detail:
      'A distância entre o estado que paga mais e o que paga menos caiu para apenas 1,3x em 2026. São Paulo, referência histórica, teve o menor crescimento percentual (+75,9%, com 5.274 respostas), enquanto Norte e Nordeste dispararam: Rondônia (+276,9%), Rio Grande do Norte (+206,8%) e Sergipe (+182,4%). O trabalho remoto explica parte dessa Estatística.',
  },
  {
    headline: 'Alguns dos estados no topo tem poucas respostas.',
    detail:
      'MS aparece em primeiro lugar, com R$ 11.810, mas tem apenas 176 participantes. TO, que ocupa a 3ª posição, tem só 60. O mesmo vale para Rondônia, que lidera o crescimento com 70 respostas, e Roraima, com apenas 10. Para uma leitura mais confiável, vale olhar os estados com muito volume: SP, MG, RS, SC, PR e RJ.',
  },
  {
    headline: 'O piso de 2026 supera o teto de liderança de 2021',
    detail:
      'A média geral do mercado brasileiro em 2026 (R$ 10.816) já é 23,7% maior do que o salário médio pago aos cargos mais altos de liderança (Techlead / Outro) em 2021 (R$ 8.745). Isso mostra que a régua do setor inteiro subiu tanto que o salário comum atual ultrapassou o patamar que antes pertencia ao topo.',
  },
]

export function InsightsSection() {
  return (
    <Section id="insights" index="05 · Insights" title="Insights sobre o período">
      <div className="insight-list">
        {INSIGHTS.map((insight, index) => (
          <article
            className="insight"
            key={insight.headline}
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <h3 className="insight__headline">{insight.headline}</h3>
            <p className="insight__detail">{insight.detail}</p>
          </article>
        ))}
      </div>
    </Section>
  )
}
