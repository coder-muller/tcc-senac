import { HourLine } from "./hour-line"
import { ReportsMock } from "./reports-mock"
import { Reveal } from "./reveal"
import { SectionHeading } from "./section-heading"

export function ReportsSection() {
  return (
    <section id="financas" className="scroll-mt-24 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <HourLine time="16:00" />
        <SectionHeading title="O dinheiro aparece onde foi ganho.">
          Pagamentos chegam de cada horário; despesas você lança com categoria.
          Relatórios fecha o período com receita, despesas e resultado, e mostra
          de onde veio cada parte.
        </SectionHeading>

        <Reveal className="mt-12 lg:mt-16" amount={0.15}>
          <ReportsMock />
        </Reveal>
      </div>
    </section>
  )
}
