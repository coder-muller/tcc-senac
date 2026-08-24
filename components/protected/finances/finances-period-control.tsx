"use client"

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useState } from "react"
import { type DateRange } from "react-day-picker"

import {
  PERIOD_PRESET_LABEL,
  PERIOD_PRESETS,
  type DateOnlyRange,
  type PeriodPreset,
  formatPeriodLabel,
  getPresetRange,
  matchPeriodPreset,
  shiftPeriod,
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

type FinancesPeriodControlProps = {
  from: string
  to: string
  onChange: (range: DateOnlyRange) => void
}

const chevronClassName =
  "transition-[transform,background-color,color] duration-150 ease-out-strong motion-reduce:transition-none active:scale-[0.96] motion-reduce:active:scale-100"

export function FinancesPeriodControl({
  from,
  to,
  onChange,
}: FinancesPeriodControlProps) {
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
      setOpen(false)
    }
  }

  return (
    <div className="flex min-w-0 items-center">
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label="Escolher período"
              className="-ml-2 min-w-0 truncate px-2 text-sm font-normal text-muted-foreground hover:text-foreground"
            />
          }
        >
          <span className="truncate">{label}</span>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-auto gap-3 p-3"
          aria-labelledby="finances-period-label"
        >
          <PopoverTitle id="finances-period-label" className="sr-only">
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

      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label="Período anterior"
        className={chevronClassName}
        onClick={() => onChange(shiftPeriod(range, -1))}
      >
        <ChevronLeftIcon data-icon />
      </Button>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label="Próximo período"
        className={chevronClassName}
        onClick={() => onChange(shiftPeriod(range, 1))}
      >
        <ChevronRightIcon data-icon />
      </Button>
    </div>
  )
}
