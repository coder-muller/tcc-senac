"use client"

import { useEffect, useRef, useState } from "react"
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react"

import { cn } from "@/lib/utils"

import { CustomerMock, PaymentMock, ScheduleMock } from "./flow-mocks"
import { leaveTransition, revealTransition } from "./motion"
import { SectionHeading } from "./section-heading"

type FlowMock = React.ComponentType<{ active: boolean; className?: string }>

type Step = {
  key: string
  title: string
  body: string
  Mock: FlowMock
}

const STEPS: Step[] = [
  {
    key: "customer",
    title: "Cadastre a pessoa uma vez",
    body: "Nome e telefone bastam. A partir daí, agenda, pagamentos, documentos e o histórico dos atendimentos passam a se juntar na ficha dela.",
    Mock: CustomerMock,
  },
  {
    key: "schedule",
    title: "Marque o horário",
    body: "Dia, semana ou mês. Escolha o cliente, a duração e uma cor. Quando ele chegar, marque Aguardando e veja há quanto tempo espera.",
    Mock: ScheduleMock,
  },
  {
    key: "payment",
    title: "Anexe o pagamento ao horário",
    body: "Botão direito, Adicionar pagamento. O valor entra em Finanças ligado ao horário e ao cliente, e já conta no resultado do mês em Relatórios.",
    Mock: PaymentMock,
  },
]

type FlowStepProps = {
  step: Step
  index: number
  active: boolean
  onActive: (index: number) => void
}

function FlowStep({ step, index, active, onActive }: FlowStepProps) {
  const ref = useRef<HTMLLIElement>(null)
  // A band across the middle of the viewport decides which step is current,
  // so the sticky figure changes while the reader is on the paragraph.
  const centered = useInView(ref, { margin: "-45% 0px -45% 0px" })
  const mockRef = useRef<HTMLDivElement>(null)
  const mockInView = useInView(mockRef, { once: true, amount: 0.5 })

  useEffect(() => {
    if (centered) {
      onActive(index)
    }
  }, [centered, index, onActive])

  return (
    <li
      ref={ref}
      className="relative flex flex-col gap-6 py-10 pl-8 lg:min-h-[52vh] lg:justify-center lg:py-14"
    >
      {active ? (
        <motion.span
          layoutId="flow-rail"
          className="absolute top-10 bottom-10 left-0 hidden w-px bg-foreground lg:top-14 lg:bottom-14 lg:block"
          transition={{ type: "spring", duration: 0.5, bounce: 0 }}
        />
      ) : null}
      <span className="absolute top-10 bottom-10 left-0 w-px bg-border lg:top-14 lg:bottom-14" />

      <div
        className={cn(
          "flex flex-col gap-3 transition-colors duration-300 ease-out-strong",
          active ? "text-foreground" : "lg:text-muted-foreground"
        )}
      >
        <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">
          {step.title}
        </h3>
        <p
          className={cn(
            "max-w-md text-base leading-relaxed text-pretty transition-colors duration-300 ease-out-strong",
            active ? "text-muted-foreground" : "lg:text-muted-foreground/60"
          )}
        >
          {step.body}
        </p>
      </div>

      {/* A phone has no room for a second column, so each step carries its
          own figure and it plays the first time it scrolls in. */}
      <div ref={mockRef} className="lg:hidden">
        <step.Mock active={mockInView} className="h-72" />
      </div>
    </li>
  )
}

export function FlowSection() {
  const reduce = useReducedMotion()
  const [active, setActive] = useState(0)
  const Active = STEPS[active]!.Mock

  return (
    <section
      id="como-funciona"
      className="scroll-mt-16 border-t py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading title="Um horário puxa o resto.">
          Cadastre a pessoa, marque o horário e anexe o pagamento a ele. Cada
          passo já deixa o próximo pronto, e nada precisa ser digitado duas
          vezes.
        </SectionHeading>

        <div className="mt-8 grid grid-cols-1 gap-10 lg:mt-12 lg:grid-cols-12 lg:gap-16">
          <ol className="flex min-w-0 flex-col lg:col-span-5">
            {STEPS.map((step, index) => (
              <FlowStep
                key={step.key}
                step={step}
                index={index}
                active={index === active}
                onActive={setActive}
              />
            ))}
          </ol>

          <div className="hidden lg:col-span-7 lg:block">
            <div className="sticky top-28 flex h-[calc(100vh-14rem)] max-h-[34rem] min-h-[24rem] items-center">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={STEPS[active]!.key}
                  className="w-full"
                  initial={
                    reduce
                      ? false
                      : {
                          opacity: 0,
                          transform: "translateY(12px) scale(0.985)",
                        }
                  }
                  animate={{
                    opacity: 1,
                    transform: "translateY(0px) scale(1)",
                  }}
                  exit={{
                    opacity: 0,
                    transform: "translateY(-8px) scale(0.99)",
                    transition: leaveTransition,
                  }}
                  transition={{ ...revealTransition, duration: 0.4 }}
                >
                  <Active active className="h-[22rem]" />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
