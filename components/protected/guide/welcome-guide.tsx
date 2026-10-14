"use client"

import { useState } from "react"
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
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowLeft02Icon,
  ArrowRight01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"

/**
 * A reading of where the guide is, not a control. Eight dots inside a dialog
 * this narrow cannot carry a touch target worth tapping, and the guide is
 * linear anyway: the footer buttons and the arrow keys are the way through.
 */
export function StepDots({ current }: { current: number }) {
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

type GuideDialogProps = {
  open: boolean
  onClose: () => void
}

/**
 * The guide itself, told in eight cards. It takes its open state from outside
 * so the same dialog serves the first run and the replay from the account
 * page; either way closing it is the only way out. It keeps the step it was
 * left on, so whoever reopens it remounts it to start over.
 */
export function GuideDialog({ open, onClose }: GuideDialogProps) {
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
      onClose()
      return
    }

    goTo(index + 1)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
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
            onClick={onClose}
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
              <HugeiconsIcon
                icon={ArrowLeft02Icon}
                strokeWidth={2}
                data-icon="inline-start"
              />
              Voltar
            </Button>
            <Button type="submit" autoFocus>
              {isLast ? (
                <HugeiconsIcon
                  icon={Tick02Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
              ) : null}
              {isLast ? "Tudo certo" : "Continuar"}
              {isLast ? null : (
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  strokeWidth={2}
                  data-icon="inline-end"
                />
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/**
 * The first run of the app. It is opt-out on purpose: skipping is one click
 * away and the escape key counts as skipping, because a guide that gets in the
 * way twice is a guide nobody reads once.
 */
export function WelcomeGuide() {
  const { seen, markSeen } = useGuideSeen()

  return <GuideDialog open={!seen} onClose={markSeen} />
}
