import type { ReactNode } from "react"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"

type SettingsSwitchRowProps = {
  icon: IconSvgElement
  title: string
  description: string
  /** "Beta" on the one feature that carries it, not the whole card. */
  badge?: string
  checked: boolean
  disabled?: boolean
  ariaLabel: string
  onCheckedChange: (checked: boolean) => void
  /** A way into what the switch turned on, shown only while it is on. */
  children?: ReactNode
}

/**
 * The tile fills in while the feature is on, so a glance down the list reads
 * which ones the company uses without parsing every switch.
 */
export function SettingsSwitchRow({
  icon: Icon,
  title,
  description,
  badge,
  checked,
  disabled,
  ariaLabel,
  onCheckedChange,
  children,
}: SettingsSwitchRowProps) {
  return (
    <div className="flex items-start gap-4 px-(--card-spacing) py-5">
      <span
        aria-hidden
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-150",
          checked
            ? "bg-foreground text-background"
            : "bg-muted text-muted-foreground"
        )}
      >
        <HugeiconsIcon icon={Icon} strokeWidth={2} className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-px">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-foreground">{title}</p>
          {badge ? (
            <Badge
              variant="outline"
              className="font-normal text-muted-foreground"
            >
              {badge}
            </Badge>
          ) : null}
        </div>
        <p className="text-sm text-pretty text-muted-foreground">
          {description}
        </p>
        {checked && children ? <div className="mt-2.5">{children}</div> : null}
      </div>
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        aria-label={ariaLabel}
        className="mt-2 shrink-0"
      />
    </div>
  )
}
