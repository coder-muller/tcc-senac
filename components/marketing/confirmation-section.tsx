import { ConfirmationDemo } from "./confirmation-demo"
import { Reveal } from "./reveal"
import { SectionHeading } from "./section-heading"

export function ConfirmationSection() {
  return (
    <section
      id="confirmacoes"
      className="scroll-mt-24 border-t bg-muted/30 py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading title="Quem vem, confirma pelo WhatsApp.">
          Cada horário nasce com um link próprio. Você envia a mensagem pronta,
          o cliente toca em Confirmar presença e a cerca tracejada some da sua
          agenda.
        </SectionHeading>

        <Reveal className="mt-12 lg:mt-16" amount={0.2}>
          <ConfirmationDemo className="lg:min-h-[22rem]" />
        </Reveal>
      </div>
    </section>
  )
}
