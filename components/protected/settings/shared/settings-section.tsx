import type { CSSProperties, ReactNode } from "react"

/** A label column beside its card on wide screens, stacked on phones. */
export function SettingsSection({
  id,
  title,
  description,
  index,
  children,
}: {
  id: string
  title: string
  description: string
  /** Position in the page's entrance stagger. */
  index: number
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid list-enter gap-4 py-8 last:pb-0 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-10"
      style={{ "--enter-index": index } as CSSProperties}
    >
      <div className="flex flex-col gap-1 md:pt-1">
        <h2 id={id} className="text-base font-medium">
          {title}
        </h2>
        <p className="text-sm text-pretty text-muted-foreground">
          {description}
        </p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}
