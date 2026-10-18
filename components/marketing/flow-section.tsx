"use client"

import { useRef, useState } from "react"
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react"

import { cn } from "@/lib/utils"

import { FlowStage } from "./flow-stage"
import { HourLine } from "./hour-line"
import { SectionHeading } from "./section-heading"

const STEPS = [
  {
    title: "Cadastre a pessoa uma vez",
    body: "Nome e telefone bastam. A partir daí, agenda, pagamentos, documentos e o histórico dos atendimentos passam a se juntar na ficha dela.",
  },
  {
    title: "Marque o horário",
    body: "Dia, semana ou mês. Escolha o cliente, a duração e uma cor. Quando ele chegar, marque Aguardando e veja há quanto tempo espera.",
  },
  {
    title: "Anexe o pagamento ao horário",
    body: "Botão direito, Adicionar pagamento. O valor entra em Finanças ligado ao horário e ao cliente, e já conta no resultado do mês.",
  },
] as const

/**
 * One appointment carried through the three places it ends up. The stage is
 * pinned while the page scrolls past it, and scroll decides which place the
 * block is in: the reader drives the story at their own pace, and scrolling
 * back plays it in reverse.
 */
export function FlowSection() {
  const reduce = useReducedMotion()
  const trackRef = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(0)
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  })

  // State only changes on the two thresholds, never per frame.
  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const next = Math.min(STEPS.length - 1, Math.floor(latest * STEPS.length))

    if (next !== step) {
      setStep(next)
    }
  })

  function jumpTo(index: number) {
    const track = trackRef.current

    if (!track) {
      return
    }

    const top = track.getBoundingClientRect().top + window.scrollY
    const travel = track.offsetHeight - window.innerHeight
    window.scrollTo({
      top: top + travel * ((index + 0.5) / STEPS.length),
      behavior: reduce ? "auto" : "smooth",
    })
  }

  return (
    <section id="como-funciona" className="scroll-mt-24 pt-24 sm:pt-32">
      <div className="mx-auto max-w-6xl px-6">
        <HourLine time="09:00" />
        <SectionHeading title="Um horário puxa o resto.">
          Cadastre a pessoa, marque o horário e anexe o pagamento a ele. É o
          mesmo registro do começo ao fim, e nada precisa ser digitado duas
          vezes.
        </SectionHeading>
      </div>

      <div ref={trackRef} className="relative h-[300vh]">
        <div className="sticky top-16 mx-auto flex h-[calc(100dvh-4rem)] max-w-6xl flex-col justify-center gap-8 px-6 lg:grid lg:grid-cols-12 lg:items-center lg:gap-16">
          <div className="order-2 flex flex-col gap-6 lg:order-1 lg:col-span-5">
            <div className="flex gap-1.5" role="tablist" aria-label="Passos">
              {STEPS.map((item, index) => (
                <StepSegment
                  key={item.title}
                  index={index}
                  progress={scrollYProgress}
                  current={index === step}
                  label={item.title}
                  onSelect={() => jumpTo(index)}
                />
              ))}
            </div>

            <div className="relative min-h-44">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={step}
                  className="flex flex-col gap-3"
                  initial={
                    reduce
                      ? false
                      : {
                          opacity: 0,
                          transform: "translateY(10px)",
                          filter: "blur(4px)",
                        }
                  }
                  animate={{
                    opacity: 1,
                    transform: "translateY(0px)",
                    filter: "blur(0px)",
                  }}
                  exit={{
                    opacity: 0,
                    transform: "translateY(-6px)",
                    filter: "blur(4px)",
                    transition: { duration: 0.18 },
                  }}
                  transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                >
                  <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                    {STEPS[step]!.title}
                  </h3>
                  <p className="max-w-md text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
                    {STEPS[step]!.body}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-7">
            <FlowStage step={step} className="h-72 sm:h-[24rem] lg:h-[28rem]" />
          </div>
        </div>
      </div>
    </section>
  )
}

type StepSegmentProps = {
  index: number
  progress: MotionValue<number>
  current: boolean
  label: string
  onSelect: () => void
}

/**
 * A third of the scroll, filled as the reader moves through it. Also a way
 * to jump: a click scrolls to the middle of that step.
 */
function StepSegment({
  index,
  progress,
  current,
  label,
  onSelect,
}: StepSegmentProps) {
  const scaleX = useTransform(
    progress,
    [index / STEPS.length, (index + 1) / STEPS.length],
    [0, 1]
  )

  return (
    <button
      type="button"
      role="tab"
      aria-selected={current}
      aria-label={label}
      onClick={onSelect}
      className="group flex h-6 flex-1 items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <span
        className={cn(
          "relative h-0.5 w-full overflow-hidden rounded-full bg-border transition-colors duration-150",
          "group-hover:bg-foreground/25"
        )}
      >
        <motion.span
          className="absolute inset-0 origin-left rounded-full bg-foreground"
          style={{ scaleX }}
        />
      </span>
    </button>
  )
}
