import type { CSSProperties, ReactNode } from "react"

type SettingsPageHeaderProps = {
  title: string
  description: string
  /** Sits before the description, e.g. the company these settings belong to. */
  context?: ReactNode
  actions?: ReactNode
}

/** The section column is gone, so the rule under the title is what tells you
 *  the page started — the settings pages are otherwise a stack of cards. */
export function SettingsPageHeader({
  title,
  description,
  context,
  actions,
}: SettingsPageHeaderProps) {
  return (
    <header
      className="flex list-enter flex-col gap-6 border-b pb-6 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3"
      style={{ "--enter-index": 1 } as CSSProperties}
    >
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5">
          {context}
          <p className="text-sm text-pretty text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      {actions ? (
        <div className="flex items-center gap-2 max-sm:w-full max-sm:*:w-full">
          {actions}
        </div>
      ) : null}
    </header>
  )
}
