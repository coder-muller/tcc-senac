"use client"

import { useRef, type KeyboardEvent } from "react"

import type { DateOnlyRange } from "@/lib/finances/period"
import {
  isReportGroupEnabled,
  REPORT_GROUP_LABEL,
  REPORT_GROUP_SHORT_LABEL,
  REPORT_SERIES_GROUPS,
  reportGroupDisabledHint,
  type ReportSeriesGroup,
} from "@/lib/reports/series"
import { cn } from "@/lib/utils"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

type ReportGroupToggleProps = {
  value: ReportSeriesGroup
  range: DateOnlyRange
  onChange: (value: ReportSeriesGroup) => void
}

function GroupLabel({ group }: { group: ReportSeriesGroup }) {
  return (
    <>
      <span className="sm:hidden">{REPORT_GROUP_SHORT_LABEL[group]}</span>
      <span className="hidden sm:inline">{REPORT_GROUP_LABEL[group]}</span>
    </>
  )
}

function nextEnabledGroup(
  range: DateOnlyRange,
  current: ReportSeriesGroup,
  direction: 1 | -1
) {
  const currentIndex = REPORT_SERIES_GROUPS.indexOf(current)

  for (let step = 1; step <= REPORT_SERIES_GROUPS.length; step += 1) {
    const index =
      (currentIndex + direction * step + REPORT_SERIES_GROUPS.length) %
      REPORT_SERIES_GROUPS.length
    const candidate = REPORT_SERIES_GROUPS[index]

    if (candidate && isReportGroupEnabled(range, candidate)) {
      return candidate
    }
  }

  return current
}

function firstEnabledGroup(range: DateOnlyRange, fromEnd = false) {
  const groups = fromEnd
    ? [...REPORT_SERIES_GROUPS].reverse()
    : REPORT_SERIES_GROUPS

  return groups.find((group) => isReportGroupEnabled(range, group)) ?? "day"
}

export function ReportGroupToggle({
  value,
  range,
  onChange,
}: ReportGroupToggleProps) {
  const groupRef = useRef<HTMLDivElement>(null)

  function activate(next: ReportSeriesGroup) {
    if (!isReportGroupEnabled(range, next) || next === value) {
      return
    }

    onChange(next)
    groupRef.current
      ?.querySelector<HTMLButtonElement>(`[data-group="${next}"]`)
      ?.focus()
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let next: ReportSeriesGroup | undefined

    if (event.key === "ArrowRight") {
      next = nextEnabledGroup(range, value, 1)
    } else if (event.key === "ArrowLeft") {
      next = nextEnabledGroup(range, value, -1)
    } else if (event.key === "Home") {
      next = firstEnabledGroup(range)
    } else if (event.key === "End") {
      next = firstEnabledGroup(range, true)
    } else {
      return
    }

    if (!next || next === value) {
      return
    }

    event.preventDefault()
    activate(next)
  }

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-label="Agrupamento do gráfico"
      onKeyDown={onKeyDown}
      className="relative isolate grid h-8 w-full grid-cols-4 overflow-hidden rounded-md border border-input shadow-xs sm:w-auto"
    >
      <div
        aria-hidden
        data-group={value}
        className={cn(
          "pointer-events-none absolute inset-0 z-0 grid grid-cols-4",
          "transition-[clip-path] duration-200 ease-in-out-strong",
          "motion-reduce:transition-none",
          "data-[group=day]:[clip-path:inset(0_75%_0_0)]",
          "data-[group=month]:[clip-path:inset(0_50%_0_25%)]",
          "data-[group=quarter]:[clip-path:inset(0_25%_0_50%)]",
          "data-[group=year]:[clip-path:inset(0_0_0_75%)]"
        )}
      >
        {REPORT_SERIES_GROUPS.map((group) => (
          <span
            key={group}
            className="flex items-center justify-center bg-muted px-2.5 text-sm font-medium text-foreground sm:px-3"
          >
            <GroupLabel group={group} />
          </span>
        ))}
      </div>

      {REPORT_SERIES_GROUPS.map((group) => {
        const selected = value === group
        const enabled = isReportGroupEnabled(range, group)

        const button = (
          <button
            type="button"
            role="radio"
            data-group={group}
            aria-checked={selected}
            aria-label={REPORT_GROUP_LABEL[group]}
            aria-disabled={!enabled || undefined}
            tabIndex={selected ? 0 : -1}
            disabled={!enabled}
            className={cn(
              "relative z-10 flex h-full w-full items-center justify-center px-2.5 text-sm font-medium outline-none sm:px-3",
              "transition-colors duration-150 ease-out",
              "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
              "motion-reduce:transition-none",
              "disabled:pointer-events-none disabled:opacity-50",
              selected
                ? "text-transparent"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => activate(group)}
          >
            <span aria-hidden="true">
              <GroupLabel group={group} />
            </span>
          </button>
        )

        return (
          <span
            key={group}
            className={cn("min-w-0", !enabled && "cursor-not-allowed")}
          >
            {enabled ? (
              button
            ) : (
              <Tooltip>
                <TooltipTrigger
                  render={<span className="flex h-full cursor-not-allowed" />}
                >
                  {button}
                </TooltipTrigger>
                <TooltipContent>
                  {reportGroupDisabledHint(range, group)}
                </TooltipContent>
              </Tooltip>
            )}
          </span>
        )
      })}
    </div>
  )
}
