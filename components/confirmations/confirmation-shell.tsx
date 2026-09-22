import type { ReactNode } from "react"

import { LogoIcon } from "@/components/ui/logo-icon"

/**
 * The client lands here from a link, sees one thing, and leaves. No nav, no
 * account, no way back into the app.
 */
export function ConfirmationShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <main className="ease-out-quart w-full max-w-sm animate-in space-y-10 duration-500 fade-in slide-in-from-bottom-2 motion-reduce:animate-none">
        <div className="flex items-center justify-center gap-2.5">
          <LogoIcon className="size-4 text-foreground" />
          <span className="text-xs font-semibold tracking-[0.2em] uppercase">
            Moment
          </span>
        </div>
        {children}
      </main>
    </div>
  )
}

export function ConfirmationNotice({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="space-y-2 text-center">
      <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
        {title}
      </h1>
      <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
        {description}
      </p>
    </div>
  )
}
