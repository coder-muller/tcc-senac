"use client"

import { formatToolbarTitle, type CalendarView } from "@/lib/calendar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Add01Icon,
  Layers01Icon,
} from "@hugeicons/core-free-icons"

type CalendarToolbarProps = {
  date: Date
  view: CalendarView
  canCreate: boolean
  /** Packages are a feature: hidden while the organization has it off. */
  canCreateSeries: boolean
  onToday: () => void
  onPrevious: () => void
  onNext: () => void
  onViewChange: (view: CalendarView) => void
  onCreate: () => void
  onCreateSeries: () => void
}

const VIEW_OPTIONS: { value: CalendarView; label: string }[] = [
  { value: "day", label: "Dia" },
  { value: "week", label: "Semana" },
  { value: "month", label: "Mês" },
]

export function CalendarToolbar({
  date,
  view,
  canCreate,
  canCreateSeries,
  onToday,
  onPrevious,
  onNext,
  onViewChange,
  onCreate,
  onCreateSeries,
}: CalendarToolbarProps) {
  const title = formatToolbarTitle(date, view)
  const compactTitle = formatToolbarTitle(date, view, { compact: true })
  const viewLabel =
    VIEW_OPTIONS.find((option) => option.value === view)?.label ?? view

  return (
    <div className="flex items-center gap-1 border-b px-3 py-2 md:gap-2 md:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-0.5 md:gap-1.5">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onToday}
          aria-keyshortcuts="t"
          className="hidden shrink-0 md:inline-flex"
        >
          Hoje
          <ShortcutKbd keys={["t"]} data-icon="inline-end" />
        </Button>
        <div className="flex items-center">
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Período anterior"
            onClick={onPrevious}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} data-icon />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Próximo período"
            onClick={onNext}
          >
            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon />
          </Button>
        </div>
        <h1
          id="calendar-title"
          title={title}
          className="min-w-0 truncate font-heading text-sm font-semibold tracking-tight md:text-base"
        >
          <span className="md:hidden">{compactTitle}</span>
          <span className="hidden md:inline">{title}</span>
        </h1>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0 md:hidden"
              aria-label="Vista do calendário"
            />
          }
        >
          {viewLabel}
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            strokeWidth={2}
            data-icon="inline-end"
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-36">
          <DropdownMenuItem onClick={onToday}>Hoje</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup
            value={view}
            onValueChange={(next) => {
              if (next === "day" || next === "week" || next === "month") {
                onViewChange(next)
              }
            }}
          >
            {VIEW_OPTIONS.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <ToggleGroup
        value={[view]}
        variant="outline"
        size="sm"
        spacing={0}
        aria-label="Vista do calendário"
        aria-keyshortcuts="."
        className="hidden md:flex"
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
      {canCreate && canCreateSeries ? (
        <Button
          type="button"
          size="icon-sm"
          variant="outline"
          onClick={onCreateSeries}
          className="shrink-0 md:w-auto md:gap-1 md:px-2.5 md:has-data-[icon=inline-start]:pl-1.5"
          aria-label="Novo pacote"
          aria-keyshortcuts="p"
        >
          <HugeiconsIcon
            icon={Layers01Icon}
            strokeWidth={2}
            data-icon="inline-start"
          />
          <span className="hidden md:inline">Novo pacote</span>
          <ShortcutKbd keys={["p"]} data-icon="inline-end" />
        </Button>
      ) : null}
      {canCreate ? (
        <Button
          type="button"
          size="icon-sm"
          onClick={onCreate}
          className="shrink-0 md:w-auto md:gap-1 md:px-2.5 md:has-data-[icon=inline-start]:pl-1.5"
          aria-label="Novo evento"
          aria-keyshortcuts="n"
        >
          <HugeiconsIcon
            icon={Add01Icon}
            strokeWidth={2}
            data-icon="inline-start"
          />
          <span className="hidden md:inline">Novo evento</span>
          <ShortcutKbd keys={["n"]} data-icon="inline-end" />
        </Button>
      ) : null}
    </div>
  )
}
