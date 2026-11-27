import type { ReactNode } from "react"
import Link from "next/link"

import { LogoIcon } from "@/components/ui/logo-icon"
import { cn } from "@/lib/utils"

export function AuthHeading({
  title,
  description,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col gap-1 text-center", className)}>
      <h1 className="text-2xl font-bold tracking-tight text-balance">
        {title}
      </h1>
      {description ? (
        <p className="text-sm text-pretty text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  )
}

/** Email in a sentence: moves to its own line as a whole, breaking only when longer than the line. */
export function AuthEmail({ children }: { children: ReactNode }) {
  return (
    <strong className="inline-block max-w-full font-medium [overflow-wrap:anywhere] text-foreground">
      {children}
    </strong>
  )
}

/**
 * The shared frame of every auth page. Without a `title` the page puts its own
 * heading inside its content (the reset flow changes it per step).
 */
export function AuthShell({
  title,
  description,
  children,
}: {
  title?: ReactNode
  description?: ReactNode
  children: ReactNode
}) {
  return (
    <main className="flex min-h-svh items-center justify-center px-4 py-12 sm:px-6">
      <div className="flex w-full max-w-sm animate-in flex-col gap-8 duration-500 ease-out-strong fade-in slide-in-from-bottom-2 motion-reduce:animate-none">
        <div
          className={cn(
            "flex flex-col items-center gap-6 text-center",
            !title && "-mb-2"
          )}
        >
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-md px-1.5 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <LogoIcon className="size-4" />
            <span className="text-xs font-semibold tracking-[0.2em] uppercase">
              Moment
            </span>
          </Link>

          {title ? (
            <AuthHeading title={title} description={description} />
          ) : null}
        </div>

        {children}
      </div>
    </main>
  )
}

export function AuthFooter({ children }: { children: ReactNode }) {
  return <p className="text-center text-sm text-muted-foreground">{children}</p>
}

export function AuthTerms() {
  return (
    <p className="text-center text-xs leading-relaxed text-pretty text-muted-foreground">
      Ao continuar, você concorda com os termos de uso e a política de
      privacidade do Moment.
    </p>
  )
}
