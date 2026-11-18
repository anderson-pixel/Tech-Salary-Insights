import { Section } from '../components/Section'

const INSIGHTS = [
  {
    headline: 'O salário quase dobrou, mas não foi em ritmo constante.',
    detail:
      'A média saiu de R$ 5.420 pra R$ 10.816 (+99,6%, CAGR de 14,8%). Só que o grosso do ganho veio logo no começo: +38,4% em 2022. Depois disso, três anos de crescimento mais morno (+10,0%, +5.4% e +9,9%) e uma retomada em 2026 (+13,2%). Ou seja, foi um salto grande seguido de um platô, e não uma subida linear.',
  },
  {
    headline: 'As senioridades mais altas cresceram mais.',
    detail:
      'Techlead é a senioridade que mais valorizou: +120,6%, indo de R$ 8.745 pra R$ 19.290 na comparação do dashboard. Em 2026 esse grupo chega a R$ 20.602, quase o dobro da média geral. Isso sugere que a distância entre as senioridades está aumentando.',
  },
  {
    headline: 'o Brasil ficou mais homogêneo, e o “Sudeste premium” perdeu força.',
    detail:
      'A diferença entre o estado que mais paga e o que menos paga é de só 1,3x em 2026. e São Paulo, que sempre foi a referência, foi o estado que menos cresceu (+75,9%, com 5.274 participantes), enquanto Norte e Nordeste puxaram a alta: RO (+276,9%), RN (+206,8%) e SE (+182,4%). Essa métrica faz sentido com o avanço do trabalho remoto.',
  },
  {
    headline: 'Alguns dos estados no topo tem poucas respostas.',
    detail:
      'MS aparece em primeiro lugar, com R$ 11.810, mas tem apenas 176 participantes. TO, que ocupa a 3ª posição, tem só 60. O mesmo vale para Rondônia, que lidera o crescimento com 70 respostas, e Roraima, com apenas 10. Para uma leitura mais confiável, vale olhar os estados com muito volume: SP, MG, RS, SC, PR e RJ.',
  },
  {
    headline: 'A base de participantes cresceu +36,3% em 2026, e isso pode afetar a comparação.',
    detail:
      'A média subiu 13,2%, mas o número de respondentes saltou de forma bem maior no mesmo ano. Quando a amostra muda tanto, parte da variação salarial pode refletir mudança de perfil de quem respondeu, e não só aumento real de salário. Vale tratar o crescimento de 2026 como um sinal, não como uma conclusão definitiva.',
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
