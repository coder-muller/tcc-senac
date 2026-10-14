"use client"
import { useId, useState } from "react"
import { type DateRange } from "react-day-picker"

import {
  PERIOD_PRESET_LABEL,
  PERIOD_PRESETS,
  type DateOnlyRange,
  type PeriodPreset,
  formatPeriodLabel,
  getPresetRange,
  matchPeriodPreset,
} from "@/lib/finances/period"
import { parseDateValue, toDateValue } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon } from "@hugeicons/core-free-icons"

type PeriodControlProps = {
  from: string
  to: string
  onChange: (range: DateOnlyRange) => void
  align?: "start" | "center" | "end"
  className?: string
}

export function PeriodControl({
  from,
  to,
  onChange,
  align = "start",
  className,
}: PeriodControlProps) {
  const labelId = useId()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<DateRange | undefined>()
  const [month, setMonth] = useState<Date | undefined>()

  const range: DateOnlyRange = { from, to }
  const label = formatPeriodLabel(range)
  const activePreset = matchPeriodPreset(range)
  const fromDate = parseDateValue(from) ?? undefined

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      const start = parseDateValue(from)
      const end = parseDateValue(to)
      setDraft(start && end ? { from: start, to: end } : undefined)
      setMonth(start ?? undefined)
    }

    setOpen(nextOpen)
  }

  function handlePresetClick(preset: PeriodPreset) {
    onChange(getPresetRange(preset))
    setOpen(false)
  }

  function handleSelect(selected: DateRange | undefined) {
    setDraft(selected)

    if (selected?.from && selected?.to) {
      onChange({
        from: toDateValue(selected.from),
        to: toDateValue(selected.to),
      })
    }
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label="Escolher período"
            className={cn(
              "h-8 w-auto gap-0.5 px-2 text-sm font-normal text-muted-foreground hover:text-foreground active:scale-[0.97] motion-reduce:active:scale-100",
              className
            )}
          />
        }
      >
        <span className="truncate tabular-nums">{label}</span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          strokeWidth={2}
          aria-hidden
          data-icon="inline-end"
          className={cn(
            "size-3.5 text-muted-foreground transition-transform duration-200 ease-out-strong motion-reduce:transition-none",
            open && "rotate-180"
          )}
        />
      </PopoverTrigger>
      <PopoverContent
        align={align}
        className="w-auto gap-3 p-3"
        aria-labelledby={labelId}
      >
        <PopoverTitle id={labelId} className="sr-only">
          {label}
        </PopoverTitle>
        <div className="flex flex-col gap-0.5">
          {PERIOD_PRESETS.map((preset) => (
            <Button
              key={preset}
              type="button"
              variant="ghost"
              size="sm"
              aria-pressed={activePreset === preset}
              className={cn(
                "w-full justify-start",
                activePreset === preset && "bg-muted text-foreground"
              )}
              onClick={() => handlePresetClick(preset)}
            >
              {PERIOD_PRESET_LABEL[preset]}
            </Button>
          ))}
        </div>
        <Separator />
        <Calendar
          mode="range"
          selected={draft}
          month={month ?? fromDate}
          onMonthChange={setMonth}
          onSelect={handleSelect}
          captionLayout="dropdown"
        />
      </PopoverContent>
    </Popover>
  )
}
