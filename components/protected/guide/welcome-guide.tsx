"use client"

import { useState } from "react"
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"

import { GUIDE_STEPS } from "./guide-steps"
import { useGuideSeen } from "./use-guide-seen"

function StepDots({
  current,
  onSelect,
}: {
  current: number
  onSelect: (index: number) => void
}) {
  return (
    <div
      role="group"
      aria-label="Etapas do guia"
      className="flex items-center gap-1.5"
    >
      {GUIDE_STEPS.map((step, index) => {
        const active = index === current

        return (
          <button
            key={step.key}
            type="button"
            aria-label={`Etapa ${index + 1}: ${step.title}`}
            aria-current={active ? "step" : undefined}
            onClick={() => onSelect(index)}
            className="group -my-2 py-2 outline-none"
          >
            <span
              className={cn(
                "block h-1.5 rounded-full transition-[width,background-color] duration-200 ease-out-strong group-focus-visible:ring-2 group-focus-visible:ring-ring/50 motion-reduce:transition-[background-color]",
                active
                  ? "w-5 bg-foreground"
                  : index < current
                    ? "w-1.5 bg-foreground/40"
                    : "w-1.5 bg-border"
              )}
            />
          </button>
        )
      })}
    </div>
  )
}

/**
 * The first run of the app, in eight cards. It is opt-out on purpose: skipping
 * is one click away and the escape key counts as skipping, because a guide
 * that gets in the way twice is a guide nobody reads once.
 */
export function WelcomeGuide() {
  const { seen, markSeen } = useGuideSeen()
  const [index, setIndex] = useState(0)
  // Forward slides the card in from the right, back from the left, so the
  // motion says which way the guide moved.
  const [direction, setDirection] = useState<"forward" | "back">("forward")

  const step = GUIDE_STEPS[index]
  const isLast = index === GUIDE_STEPS.length - 1

  function goTo(next: number) {
    if (next < 0 || next >= GUIDE_STEPS.length || next === index) return

    setDirection(next > index ? "forward" : "back")
    setIndex(next)
  }

  function goNext() {
    if (isLast) {
      markSeen()
      return
    }

    goTo(index + 1)
  }

  return (
    <Dialog
      open={!seen}
      onOpenChange={(open) => {
        if (!open) markSeen()
      }}
    >
      <DialogContent
        showCloseButton={false}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") goTo(index + 1)
          if (event.key === "ArrowLeft") goTo(index - 1)
        }}
        className="gap-5 sm:max-w-md md:max-w-lg"
      >
        <div className="flex items-center justify-between gap-4">
          <StepDots current={index} onSelect={goTo} />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={markSeen}
            className="-my-1 -mr-2 text-muted-foreground"
          >
            Pular
          </Button>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            goNext()
          }}
          className="flex flex-col gap-5"
        >
          <div
            key={step.key}
            className={cn(
              "flex flex-col gap-4 motion-reduce:animate-step-fade",
              direction === "forward"
                ? "animate-step-forward"
                : "animate-step-back"
            )}
          >
            {step.figure()}
            <div className="flex flex-col gap-2 sm:min-h-24">
              <DialogTitle className="font-heading text-lg tracking-tight">
                {step.title}
              </DialogTitle>
              <DialogDescription className="text-pretty">
                {step.body}
              </DialogDescription>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={index === 0}
              onClick={() => goTo(index - 1)}
              className={cn(index === 0 && "invisible")}
            >
              <ArrowLeftIcon data-icon="inline-start" />
              Voltar
            </Button>
            <Button type="submit" autoFocus>
              {isLast ? <CheckIcon data-icon="inline-start" /> : null}
              {isLast ? "Tudo certo" : "Continuar"}
              {isLast ? null : <ArrowRightIcon data-icon="inline-end" />}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
