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
    <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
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
        <div className="flex shrink-0 items-center gap-2">{children}</div>
      ) : null}
    </div>
  )
}
