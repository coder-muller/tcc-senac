import type { CSSProperties } from "react"

type SettingsPageHeaderProps = {
  title: string
  description: string
}

export function SettingsPageHeader({
  title,
  description,
}: SettingsPageHeaderProps) {
  return (
    <header
      className="flex list-enter flex-col gap-1"
      style={{ "--enter-index": 1 } as CSSProperties}
    >
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-sm text-muted-foreground">{description}</p>
    </header>
  )
}
