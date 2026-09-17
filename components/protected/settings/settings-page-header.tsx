import type { CSSProperties, ReactNode } from "react"

type SettingsPageHeaderProps = {
  title: string
  description: string
  actions?: ReactNode
}

/** The section column is gone, so the rule under the title is what tells you
 *  the page started — the settings pages are otherwise a stack of cards. */
export function SettingsPageHeader({
  title,
  description,
  actions,
}: SettingsPageHeaderProps) {
  return (
    <header
      className="flex list-enter flex-col gap-6 border-b pb-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3"
      style={{ "--enter-index": 1 } as CSSProperties}
    >
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {actions ? (
        <div className="flex items-center gap-2 max-sm:w-full max-sm:*:w-full">
          {actions}
        </div>
      ) : null}
    </header>
  )
}
