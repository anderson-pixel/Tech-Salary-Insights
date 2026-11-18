import { Section } from '../components/Section'

const INSIGHTS = [
  {
    headline: 'O salário praticamente dobrou, mas o ritmo desacelerou e voltou a acelerar de forma irregular.',
    detail:
      'A média foi de R$ 5.420 para R$ 10.816 (+99,6%, CAGR de 14,8%). O grosso do ganho veio cedo: +38,4% em 2022, depois uma queda forte do ritmo (+10,0%, +5,4%, +9,9%) e uma retomada em 2026 (+13,2%). A história não é de crescimento linear, e sim de um grande salto pós-2021 seguido de um platô de três anos.',
  },
  {
    headline: 'As senioridades mais altas cresceram mais, o que sugere aumento da desigualdade interna.',
    detail:
      'Techlead (R$ 20.602 em 2026) teve a maior alta do período: +120,6%, de R$ 8.745 para R$ 19.290 na comparação que o dashboard faz. Esse segmento paga quase o dobro da média geral. Vale destacar que a liderança técnica é onde o mercado mais valoriza o profissional.',
  },
  {
    headline: 'O mapa salarial se achatou: o Brasil ficou mais homogêneo, e o “Sudeste premium” perdeu força.',
    detail:
      'A diferença entre a maior e a menor média estadual é de apenas 1,3x em 2026, e SP, historicamente referência, foi o estado que menos cresceu (+75,9%, com 5.274 participantes). Já os estados do Norte e Nordeste puxaram o crescimento: RO (+276,9%), RN (+206,8%), SE (+182,4%). Isso é coerente com a consolidação do trabalho remoto, que permite ao profissional de um estado menor receber salário de empresa de outro.',
  },
  {
    headline: 'O topo do ranking de 2026 é de estados pequenos, o que exige cautela.',
    detail:
      'MS lidera (R$ 11.810) com só 176 participantes, e TO está em 3º com 60. Rondônia, líder de crescimento, tem 70 respostas e Roraima apenas 10. O próprio dashboard avisa sobre volatilidade. O insight real aqui é de método: o ranking de “maior salário” é sensível ao tamanho da amostra, e a leitura mais confiável vem dos estados com grande volume, como SP, MG, RS, SC, PR e RJ.',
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
