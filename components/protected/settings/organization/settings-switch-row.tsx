import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"

type SettingsSwitchRowProps = {
  title: string
  description: string
  /** "Beta" on the one feature that carries it, not the whole card. */
  badge?: string
  checked: boolean
  disabled?: boolean
  ariaLabel: string
  onCheckedChange: (checked: boolean) => void
}

export function SettingsSwitchRow({
  title,
  description,
  badge,
  checked,
  disabled,
  ariaLabel,
  onCheckedChange,
}: SettingsSwitchRowProps) {
  return (
    <div className="flex items-center justify-between gap-6 px-(--card-spacing) py-5">
      <div className="min-w-0">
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
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        aria-label={ariaLabel}
        className="shrink-0"
      />
    </div>
  )
}
