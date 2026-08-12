"use client"

import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "lucide-react"

import { formatToolbarTitle, type CalendarView } from "@/lib/calendar"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

type CalendarToolbarProps = {
  date: Date
  view: CalendarView
  onToday: () => void
  onPrevious: () => void
  onNext: () => void
  onViewChange: (view: CalendarView) => void
  onCreate: () => void
}

const VIEW_OPTIONS: { value: CalendarView; label: string }[] = [
  { value: "day", label: "Dia" },
  { value: "week", label: "Semana" },
  { value: "month", label: "Mês" },
]

export function CalendarToolbar({
  date,
  view,
  onToday,
  onPrevious,
  onNext,
  onViewChange,
  onCreate,
}: CalendarToolbarProps) {
  const title = formatToolbarTitle(date, view)

  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2 md:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <Button type="button" size="sm" variant="outline" onClick={onToday}>
          Hoje
        </Button>
        <div className="flex items-center">
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Período anterior"
            onClick={onPrevious}
          >
            <ChevronLeftIcon data-icon />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Próximo período"
            onClick={onNext}
          >
            <ChevronRightIcon data-icon />
          </Button>
        </div>
        <h1
          id="calendar-title"
          className="min-w-0 truncate font-heading text-sm font-semibold tracking-tight capitalize md:text-base"
        >
          {title}
        </h1>
      </div>
      <ToggleGroup
        value={[view]}
        variant="outline"
        size="sm"
        spacing={0}
        aria-label="Vista do calendário"
        onValueChange={(next) => {
          const nextView = next[0]
          if (
            nextView === "day" ||
            nextView === "week" ||
            nextView === "month"
          ) {
            onViewChange(nextView)
          }
        }}
      >
        {VIEW_OPTIONS.map((option) => (
          <ToggleGroupItem
            key={option.value}
            value={option.value}
            className="px-3"
          >
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Button
        type="button"
        size="sm"
        onClick={onCreate}
        className="shrink-0"
        aria-label="Novo evento"
      >
        <PlusIcon data-icon="inline-start" />
        <span className="hidden sm:inline">Novo evento</span>
      </Button>
    </div>
  )
}
