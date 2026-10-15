"use client"

import { useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"

import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowLeft02Icon,
  ArrowRight01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"

export type DialogStep = {
  key: string
  title: string
  body: ReactNode
  figure: () => ReactNode
}

/**
 * A reading of where the dialog is, not a control. A row of dots inside a
 * dialog this narrow cannot carry a touch target worth tapping, and the steps
 * are linear anyway: the footer buttons and the arrow keys are the way through.
 */
export function StepDots({
  steps,
  current,
  label,
}: {
  steps: DialogStep[]
  current: number
  label: string
}) {
  return (
    <ol aria-label={label} className="flex items-center gap-1.5">
      {steps.map((step, index) => {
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

type StepsDialogProps = {
  steps: DialogStep[]
  /** Names the dots for screen readers, as in "Etapas do guia". */
  label: string
  open: boolean
  onClose: () => void
}

/**
 * A short story told in cards. It takes its open state from outside so the
 * same dialog serves the first showing and any replay; either way closing it
 * is the only way out. It keeps the step it was left on, so whoever reopens it
 * remounts it to start over.
 */
export function StepsDialog({ steps, label, open, onClose }: StepsDialogProps) {
  const [index, setIndex] = useState(0)
  // Forward slides the card in from the right, back from the left, so the
  // motion says which way the dialog moved.
  const [direction, setDirection] = useState<"forward" | "back">("forward")

  const step = steps[index]
  const isLast = index === steps.length - 1

  function goTo(next: number) {
    if (next < 0 || next >= steps.length || next === index) return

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
          <StepDots steps={steps} current={index} label={label} />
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
