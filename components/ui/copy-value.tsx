"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"

import { cn } from "@/lib/utils"

const COPY_FEEDBACK_MS = 2000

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
  const [copied, setCopied] = useState(false)
  const timeoutRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  async function handleCopy() {
    if (disabled) return

    try {
      await navigator.clipboard.writeText(value)
    } catch {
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

  return (
    <button
      type="button"
      onClick={handleCopy}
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
        <CopyIcon
          className={cn(
            "absolute inset-0 size-3.5 transition-[opacity,transform] duration-150 ease-out-strong",
            "motion-reduce:transition-none",
            copied
              ? "scale-90 opacity-0 motion-reduce:scale-100"
              : "scale-100 opacity-100"
          )}
        />
        <CheckIcon
          className={cn(
            "absolute inset-0 size-3.5 transition-[opacity,transform] duration-150 ease-out-strong",
            "motion-reduce:transition-none",
            copied
              ? "scale-100 opacity-100"
              : "scale-90 opacity-0 motion-reduce:scale-100"
          )}
        />
      </span>
      <span className="sr-only" aria-live="polite">
        {copied ? "Copiado" : ""}
      </span>
    </button>
  )
}
