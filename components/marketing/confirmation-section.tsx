import { ConfirmationDemo } from "./confirmation-demo"
import { Reveal, RevealGroup, RevealItem } from "./reveal"
import { SectionHeading } from "./section-heading"

const FACTS = [
  {
    title: "A mensagem muda",
    body: "Cinco jeitos de perguntar a mesma coisa, para quem vem toda semana não ler a mesma frase toda semana.",
  },
  {
    title: "Confirmou por telefone?",
    body: "Marque pelo botão direito, na lista do dia ou no bloco da agenda, e a cerca some do mesmo jeito.",
  },
  {
    title: "Mudou a hora, pede de novo",
    body: "Um horário que trocou de dia ou de cliente volta a aguardar resposta. A confirmação vale para o que foi combinado.",
  },
]

export function ConfirmationSection() {
  return (
    <section
      id="confirmacoes"
      className="scroll-mt-16 border-t bg-muted/30 py-24 sm:py-32"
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

        <RevealGroup className="mt-14 grid gap-8 sm:grid-cols-3 sm:gap-10">
          {FACTS.map((fact) => (
            <RevealItem key={fact.title} className="flex flex-col gap-2">
              <h3 className="text-base font-medium tracking-tight">
                {fact.title}
              </h3>
              <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
                {fact.body}
              </p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}
