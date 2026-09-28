"use client"

import { useRef } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"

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
import { revealTransition } from "./motion"
import { SectionHeading } from "./section-heading"

type Feature = {
  key: string
  title: string
  body: string
  Mock: React.ComponentType<{ active: boolean }>
  /** Grid placement; the grid has exactly as many cells as features. */
  className?: string
  /** Surface behind the figure, where a tint says what the feature is about. */
  figureClassName?: string
  /** The figure grows out of the bottom edge instead of sitting on it. */
  bleed?: boolean
}

const FEATURES: Feature[] = [
  {
    key: "packages",
    title: "Pacotes de sessões",
    body: "Feche oito sessões de uma vez. Cada uma sabe a posição no pacote e o que ainda falta pagar, mesmo se uma for cancelada.",
    Mock: PackageMock,
    className: "md:col-span-2",
    figureClassName:
      "bg-[color-mix(in_oklch,var(--event-accent)_10%,var(--card))]",
    bleed: true,
  },
  {
    key: "waiting",
    title: "Fila de espera",
    body: "Marque quem chegou e veja há quanto tempo espera, direto no bloco do horário.",
    Mock: WaitingMock,
    figureClassName:
      "bg-[color-mix(in_oklch,var(--calendar-waiting)_8%,var(--card))]",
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
    className: "md:col-span-2",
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
    className: "md:col-span-2 lg:col-span-1",
  },
]

function FeatureCell({ feature, index }: { feature: Feature; index: number }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  const revealed = useInView(ref, { once: true, amount: 0.25 })
  const playing = useInView(ref, { amount: 0.5 })

  return (
    <motion.article
      ref={ref}
      data-event-tone={feature.key === "packages" ? "session" : undefined}
      className={cn(
        "group/cell flex flex-col overflow-hidden rounded-2xl border bg-card",
        "transition-shadow duration-300 ease-out-strong",
        "[@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_1px_2px_-1px_oklch(0_0_0/0.1),0_16px_40px_-24px_oklch(0_0_0/0.25)]",
        feature.className
      )}
      initial={reduce ? false : { opacity: 0, transform: "translateY(16px)" }}
      animate={
        revealed || reduce
          ? { opacity: 1, transform: "translateY(0px)" }
          : undefined
      }
      transition={{ ...revealTransition, delay: (index % 3) * 0.07 }}
    >
      <div className="flex flex-col gap-1.5 p-5 sm:p-6">
        <h3 className="text-base font-medium tracking-tight">
          {feature.title}
        </h3>
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
          {feature.body}
        </p>
      </div>
      <div
        className={cn(
          "relative mt-auto flex-1 overflow-hidden px-5 sm:px-6",
          feature.bleed ? "min-h-40 pt-2" : "min-h-36 py-2 pb-6",
          feature.figureClassName
        )}
      >
        <feature.Mock active={playing} />
      </div>
    </motion.article>
  )
}

export function FeaturesSection() {
  return (
    <section id="recursos" className="scroll-mt-24 border-t py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading title="O que já vem pronto.">
          Ligue em Configurações o que o seu negócio pede. Cada recurso mora
          dentro do mesmo calendário, não em um app à parte.
        </SectionHeading>

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:mt-16 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <FeatureCell key={feature.key} feature={feature} index={index} />
          ))}
        </div>
      </div>
    </section>
  )
}
