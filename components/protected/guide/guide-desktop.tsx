"use client"

import { useRef } from "react"
import { LayoutGroup, motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowLeft02Icon,
  ArrowRight01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { LogoIcon } from "@/components/ui/logo-icon"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"

import type { GuideViewProps } from "./welcome-guide"

/**
 * The guide on a computer: a table of contents on the left, so a replay can
 * jump straight to the one chapter it came back for, and the stage on the
 * right. The index marks its active row the way the sidebar does — card
 * surface, steel bar on the leading edge — and the marker slides between
 * rows instead of blinking, so the eye follows it down the list.
 */
export function GuideDesktop({
  open,
  onClose,
  chapters,
  index,
  direction,
  goTo,
  goNext,
}: GuideViewProps) {
  const reduce = useReducedMotion()
  const nextRef = useRef<HTMLButtonElement>(null)
  const chapter = chapters[index]
  const isLast = index === chapters.length - 1

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        initialFocus={nextRef}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") goTo(index + 1)
          if (event.key === "ArrowLeft") goTo(index - 1)
        }}
        className="max-h-[calc(100dvh-2rem)] grid-cols-[13rem_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-[54rem]"
      >
        <nav
          aria-label="Capítulos do guia"
          className="flex min-h-0 flex-col gap-4 border-r bg-muted/40 p-3"
        >
          <div className="flex items-center gap-2 px-2 pt-1.5">
            <LogoIcon className="size-4" />
            <span className="text-sm font-semibold tracking-tight">
              Guia do Moment
            </span>
          </div>

          <LayoutGroup id="guide-index">
            <ol className="-m-1 flex min-h-0 flex-col gap-0.5 overflow-y-auto overscroll-contain p-1">
              {chapters.map((item, itemIndex) => {
                const active = itemIndex === index
                const done = itemIndex < index

                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      aria-current={active ? "step" : undefined}
                      onClick={() => goTo(itemIndex)}
                      className={cn(
                        "relative flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-sm transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                        active
                          ? "font-medium text-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      {active ? (
                        <motion.span
                          layoutId="guide-index-active"
                          className="absolute inset-0 rounded-md bg-card shadow-[inset_2px_0_0_var(--brand),0_1px_2px_0_oklch(0_0_0/0.05)] ring-1 ring-border"
                          transition={
                            reduce
                              ? { duration: 0 }
                              : { type: "spring", duration: 0.35, bounce: 0 }
                          }
                        />
                      ) : null}
                      <span
                        className={cn(
                          "relative flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] tabular-nums transition-colors duration-200",
                          done
                            ? "bg-foreground text-background"
                            : active
                              ? "text-brand"
                              : "text-muted-foreground"
                        )}
                      >
                        {done ? (
                          <HugeiconsIcon
                            icon={Tick02Icon}
                            strokeWidth={3}
                            className="size-2.5"
                          />
                        ) : (
                          itemIndex + 1
                        )}
                      </span>
                      <span className="relative truncate">{item.label}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </LayoutGroup>

          <div className="mt-auto flex items-center justify-between gap-2 pl-2">
            <span className="text-xs text-muted-foreground tabular-nums">
              {index + 1} de {chapters.length}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-muted-foreground"
            >
              Pular guia
            </Button>
          </div>
        </nav>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            goNext()
          }}
          className="flex min-h-0 min-w-0 flex-col gap-5 overflow-y-auto overscroll-contain p-6"
        >
          <div
            key={chapter.key}
            className={cn(
              "motion-reduce:animate-step-fade",
              direction === "forward"
                ? "animate-step-forward"
                : "animate-step-back"
            )}
          >
            {chapter.scene()}
          </div>

          {/* Title, words and keys arrive one after the other, a beat behind
              the stage, so the eye lands on the scene first. */}
          <div
            key={`${chapter.key}-text`}
            className="flex min-h-36 flex-col gap-2"
          >
            <DialogTitle className="animate-rise font-heading text-xl font-semibold tracking-tight text-balance motion-reduce:animate-quiet-fade">
              {chapter.title}
            </DialogTitle>
            <DialogDescription className="max-w-[60ch] animate-rise text-pretty [animation-delay:60ms] motion-reduce:animate-quiet-fade">
              {chapter.body}
            </DialogDescription>
            {chapter.shortcuts ? (
              <ul className="mt-1.5 flex animate-rise flex-wrap gap-x-5 gap-y-2 [animation-delay:120ms] motion-reduce:animate-quiet-fade">
                {chapter.shortcuts.map((shortcut) => (
                  <li
                    key={shortcut.label}
                    className="flex items-center gap-2 text-xs text-muted-foreground"
                  >
                    <ShortcutKbd keys={shortcut.keys} />
                    {shortcut.label}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="mt-auto flex items-center justify-between gap-2">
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
            <Button ref={nextRef} type="submit">
              {isLast ? (
                <HugeiconsIcon
                  icon={Tick02Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
              ) : null}
              {isLast ? "Começar a usar" : "Continuar"}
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
