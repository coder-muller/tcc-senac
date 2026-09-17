import type { ReactNode } from "react"

type CustomerSectionHeaderProps = {
  title: string
  /** A one-line count or total under the title; hidden while it loads. */
  summary?: ReactNode
  children?: ReactNode
}

/** Title row of a customer section, with its primary action to the right. */
export function CustomerSectionHeader({
  title,
  summary,
  children,
}: CustomerSectionHeaderProps) {
  return (
    // On phones the action drops under the title and takes the full width,
    // the way the customers page does; side by side only from `sm` up.
    <div className="flex min-h-9 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex min-w-0 flex-col">
        <h2 className="font-heading text-lg font-semibold tracking-tight">
          {title}
        </h2>
        {summary ? (
          <p className="text-sm text-muted-foreground tabular-nums">
            {summary}
          </p>
        ) : null}
      </div>
      {children ? (
        <div className="flex shrink-0 items-center gap-2 *:w-full sm:*:w-auto">
          {children}
        </div>
      ) : null}
    </div>
  )
}
