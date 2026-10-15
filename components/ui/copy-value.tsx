"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon, Copy01Icon } from "@hugeicons/core-free-icons"

const COPY_FEEDBACK_MS = 2000

const iconSwapClassName =
  "absolute inset-0 transition-[opacity,transform,filter] duration-150 ease-out-strong motion-reduce:transition-none motion-reduce:scale-100 motion-reduce:blur-none"

function useCopyToClipboard() {
  const [copied, setCopied] = useState(false)
  const timeoutRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      toast.error("Não foi possível copiar")
      return
    }

    setCopied(true)
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current)
    }
    timeoutRef.current = window.setTimeout(() => {
      setCopied(false)
      timeoutRef.current = null
    }, COPY_FEEDBACK_MS)
  }

  return { copied, copy }
}

type CopyValueProps = {
  value: string
  disabled?: boolean
  className?: string
  children?: ReactNode
}

export function CopyValue({
  value,
  disabled = false,
  className,
  children,
}: CopyValueProps) {
  const { copied, copy } = useCopyToClipboard()

  return (
    <button
      type="button"
      onClick={() => void copy(value)}
      disabled={disabled}
      className={cn(
        "inline-flex max-w-full min-w-0 items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 align-baseline text-foreground",
        "transition-colors duration-150 ease-out-strong",
        "hover:bg-muted/80 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
        "disabled:pointer-events-none disabled:opacity-50",
        "active:scale-[0.96] motion-reduce:active:scale-100",
        "motion-reduce:transition-none",
        className
      )}
      aria-label={copied ? "Copiado" : `Copiar ${value}`}
    >
      <span className="truncate font-medium">{children ?? value}</span>
      <span className="relative size-3.5 shrink-0" aria-hidden>
        <HugeiconsIcon
          icon={Copy01Icon}
          strokeWidth={2}
          className={cn(
            iconSwapClassName,
            "size-3.5",
            copied
              ? "scale-[0.25] opacity-0 blur-[4px]"
              : "scale-100 opacity-100 blur-none"
          )}
        />
        <HugeiconsIcon
          icon={Tick02Icon}
          strokeWidth={2}
          className={cn(
            iconSwapClassName,
            "size-3.5",
            copied
              ? "scale-100 opacity-100 blur-none"
              : "scale-[0.25] opacity-0 blur-[4px]"
          )}
        />
      </span>
      <span className="sr-only" aria-live="polite">
        {copied ? "Copiado" : ""}
      </span>
    </button>
  )
}

type CopyButtonProps = {
  value: string
  label: string
  className?: string
}

export function CopyButton({ value, label, className }: CopyButtonProps) {
  const { copied, copy } = useCopyToClipboard()

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={copied ? "Copiado" : `Copiar ${label.toLowerCase()}`}
      onClick={() => void copy(value)}
      className={cn(
        "relative shrink-0 text-muted-foreground after:absolute after:-inset-2 after:content-['']",
        "hover:text-foreground",
        className
      )}
    >
      <span className="relative size-3" aria-hidden>
        <HugeiconsIcon
          icon={Copy01Icon}
          strokeWidth={2}
          className={cn(
            iconSwapClassName,
            copied
              ? "scale-[0.25] opacity-0 blur-[4px]"
              : "scale-100 opacity-100 blur-none"
          )}
        />
        <HugeiconsIcon
          icon={Tick02Icon}
          strokeWidth={2}
          className={cn(
            iconSwapClassName,
            copied
              ? "scale-100 opacity-100 blur-none"
              : "scale-[0.25] opacity-0 blur-[4px]"
          )}
        />
      </span>
      <span className="sr-only" aria-live="polite">
        {copied ? "Copiado" : ""}
      </span>
    </Button>
  )
}
