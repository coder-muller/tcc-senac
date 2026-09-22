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

/**
 * A reading of where the guide is, not a control. Eight dots inside a dialog
 * this narrow cannot carry a touch target worth tapping, and the guide is
 * linear anyway: the footer buttons and the arrow keys are the way through.
 */
function StepDots({ current }: { current: number }) {
  return (
    <ol aria-label="Etapas do guia" className="flex items-center gap-1.5">
      {GUIDE_STEPS.map((step, index) => {
        const active = index === current

        return (
          <li
            key={step.key}
            aria-current={active ? "step" : undefined}
            className={cn(
              "h-1.5 rounded-full transition-[width,background-color] duration-200 ease-out-strong motion-reduce:transition-[background-color]",
              active
                ? "w-5 bg-foreground"
                : index < current
                  ? "w-1.5 bg-foreground/40"
                  : "w-1.5 bg-border"
            )}
          >
            <span className="sr-only">{`Etapa ${index + 1}: ${step.title}`}</span>
          </li>
        )
      })}
    </ol>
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
          <StepDots current={index} />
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
