"use client"

import { useRef, useState } from "react"
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react"

import { cn } from "@/lib/utils"

import {
  AnamnesisMock,
  DocumentsMock,
  PackageMock,
  RealtimeMock,
  SearchMock,
  TeamMock,
  WaitingMock,
} from "./feature-mocks"
import { HourLine } from "./hour-line"
import { easeOutStrong } from "./motion"
import { Reveal } from "./reveal"
import { SectionHeading } from "./section-heading"

type Feature = {
  key: string
  title: string
  body: string
  Mock: React.ComponentType<{ active: boolean }>
  /** Surface behind the figure, where a tint says what the feature is about. */
  figureClassName?: string
  /** The figure grows out of the bottom edge instead of floating in the middle. */
  bleed?: boolean
}

const FEATURES: Feature[] = [
  {
    key: "packages",
    title: "Pacotes de sessões",
    body: "Feche oito sessões de uma vez. Cada uma sabe a posição no pacote e o que ainda falta pagar, mesmo se uma for cancelada.",
    Mock: PackageMock,
    figureClassName:
      "bg-[color-mix(in_oklch,var(--event-accent)_8%,var(--card))]",
    bleed: true,
  },
  {
    key: "waiting",
    title: "Fila de espera",
    body: "Marque quem chegou e veja há quanto tempo espera, direto no bloco do horário.",
    Mock: WaitingMock,
    figureClassName:
      "bg-[color-mix(in_oklch,var(--calendar-waiting)_7%,var(--card))]",
  },
  {
    key: "search",
    title: "Busca em tudo",
    body: "Tecle F. Clientes, horários, pagamentos, notas, documentos, categorias e membros, de qualquer página.",
    Mock: SearchMock,
    bleed: true,
  },
  {
    key: "anamnesis",
    title: "Anamnese",
    body: "Monte a ficha com as suas perguntas, preencha na ficha do cliente e imprima com o termo de responsabilidade.",
    Mock: AnamnesisMock,
    bleed: true,
  },
  {
    key: "documents",
    title: "Documentos e histórico",
    body: "Arraste o arquivo para a ficha. Escreva a nota do atendimento e anexe a ela o que quiser.",
    Mock: DocumentsMock,
  },
  {
    key: "team",
    title: "Equipe com permissões",
    body: "Convide quem trabalha com você. Membros marcam horários; só o dono e os administradores veem o dinheiro.",
    Mock: TeamMock,
  },
  {
    key: "realtime",
    title: "Em tempo real",
    body: "Duas abas, um calendário. O que muda em uma aparece na outra sem recarregar.",
    Mock: RealtimeMock,
  },
]

/** How long each feature stays on the stage while the panel plays itself. */
const DWELL_SECONDS = 4

/**
 * The settings screen, as the copy promises: a switch per feature. The
 * panel walks through them on its own, turning each one on and showing it
 * working beside the list; the first click hands control to the reader and
 * the tour stops.
 */
export function FeaturesSection() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { amount: 0.4 })
  const [current, setCurrent] = useState(0)
  const [enabled, setEnabled] = useState(() => new Set([0]))
  const [touring, setTouring] = useState(true)
  const playing = touring && inView && !reduce

  function show(index: number) {
    setCurrent(index)
    setEnabled((previous) => new Set(previous).add(index))
  }

  const feature = FEATURES[current]!

  return (
    <section id="recursos" className="scroll-mt-24 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <HourLine time="14:00" />
        <SectionHeading title="O que já vem pronto.">
          Ligue em Configurações o que o seu negócio pede. Cada recurso mora
          dentro do mesmo calendário, não em um app à parte.
        </SectionHeading>

        <Reveal amount={0.2} className="mt-12 lg:mt-16">
          <div
            ref={ref}
            className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6"
          >
            <div className="order-2 flex flex-col rounded-2xl border bg-card p-2 lg:order-1 lg:col-span-5">
              <p className="px-3 pt-2 pb-3 text-sm font-semibold">
                Configurações
              </p>
              <div
                role="tablist"
                aria-label="Recursos"
                aria-orientation="vertical"
                className="flex flex-col gap-0.5"
              >
                {FEATURES.map((item, index) => (
                  <FeatureRow
                    key={item.key}
                    title={item.title}
                    selected={index === current}
                    on={enabled.has(index)}
                    playing={playing && index === current}
                    onSelect={() => {
                      setTouring(false)
                      show(index)
                    }}
                    onDwellEnd={() => show((index + 1) % FEATURES.length)}
                  />
                ))}
              </div>
            </div>

            <div
              role="tabpanel"
              aria-label={feature.title}
              className="relative order-1 h-[26rem] overflow-hidden rounded-2xl border bg-card lg:order-2 lg:col-span-7 lg:h-auto lg:min-h-[30rem]"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={feature.key}
                  data-event-tone={
                    feature.key === "packages" ? "session" : undefined
                  }
                  className={cn(
                    "absolute inset-0 flex flex-col",
                    feature.figureClassName
                  )}
                  initial={
                    reduce
                      ? false
                      : {
                          opacity: 0,
                          transform: "translateY(12px)",
                          filter: "blur(6px)",
                        }
                  }
                  animate={{
                    opacity: 1,
                    transform: "translateY(0px)",
                    filter: "blur(0px)",
                  }}
                  exit={{
                    opacity: 0,
                    transform: "translateY(-8px)",
                    filter: "blur(6px)",
                    transition: { duration: 0.2, ease: easeOutStrong },
                  }}
                  transition={{ duration: 0.45, ease: easeOutStrong }}
                >
                  <div className="flex flex-col gap-1.5 p-6 sm:p-8">
                    <h3 className="text-lg font-semibold tracking-tight sm:text-xl">
                      {feature.title}
                    </h3>
                    <p className="max-w-md text-sm leading-relaxed text-pretty text-muted-foreground">
                      {feature.body}
                    </p>
                  </div>
                  <div
                    className={cn(
                      "flex flex-1 flex-col px-6 sm:px-10",
                      feature.bleed ? "justify-end" : "justify-center pb-8"
                    )}
                  >
                    <div className="mx-auto w-full max-w-md">
                      <feature.Mock active />
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

type FeatureRowProps = {
  title: string
  selected: boolean
  on: boolean
  playing: boolean
  onSelect: () => void
  onDwellEnd: () => void
}

function FeatureRow({
  title,
  selected,
  on,
  playing,
  onSelect,
  onDwellEnd,
}: FeatureRowProps) {
  const reduce = useReducedMotion()

  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onSelect}
      className={cn(
        "relative isolate flex h-12 items-center gap-3 overflow-hidden rounded-xl px-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        "transition-colors duration-150",
        selected
          ? "text-foreground"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {selected ? (
        <motion.span
          layoutId="feature-row"
          className="absolute inset-0 -z-10 rounded-xl bg-muted"
          transition={
            reduce
              ? { duration: 0 }
              : { type: "spring", duration: 0.4, bounce: 0 }
          }
        />
      ) : null}

      <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
      <Switch on={on} />

      {/* The dwell timer: when it fills, the tour moves to the next row. */}
      {playing ? (
        <motion.span
          className="absolute inset-x-3 bottom-0 h-px origin-left bg-foreground/40"
          initial={{ transform: "scaleX(0)" }}
          animate={{ transform: "scaleX(1)" }}
          transition={{ duration: DWELL_SECONDS, ease: "linear" }}
          onAnimationComplete={onDwellEnd}
        />
      ) : null}
    </button>
  )
}

/** Same shape as the app's switch; the thumb slides on a spring. */
function Switch({ on }: { on: boolean }) {
  const reduce = useReducedMotion()

  return (
    <span
      aria-hidden
      className={cn(
        "flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200",
        on ? "bg-foreground" : "bg-foreground/15"
      )}
    >
      <motion.span
        className="size-4 rounded-full bg-background shadow-sm"
        initial={false}
        animate={{ transform: on ? "translateX(16px)" : "translateX(0px)" }}
        transition={
          reduce
            ? { duration: 0 }
            : { type: "spring", duration: 0.35, bounce: 0.2 }
        }
      />
    </span>
  )
}
