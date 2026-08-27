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
      className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1"
    >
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
              "border-b pb-1 text-sm outline-none",
              "transition-colors duration-150 ease-out motion-reduce:transition-none",
              "focus-visible:text-foreground",
              "disabled:pointer-events-none disabled:opacity-40",
              selected
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
            onClick={() => activate(group)}
          >
            <GroupLabel group={group} />
          </button>
        )

        if (enabled) {
          return (
            <span key={group} className="min-w-0">
              {button}
            </span>
          )
        }

        return (
          <span key={group} className="min-w-0 cursor-not-allowed">
            <Tooltip>
              <TooltipTrigger
                render={<span className="flex cursor-not-allowed" />}
              >
                {button}
              </TooltipTrigger>
              <TooltipContent>
                {reportGroupDisabledHint(range, group)}
              </TooltipContent>
            </Tooltip>
          </span>
        )
      })}
    </div>
  )
}
