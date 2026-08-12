"use client"

import { ClockIcon, MapPinIcon, UserIcon } from "lucide-react"

import {
  formatTimeRange,
  TONE_LABELS,
  type CalendarEvent,
} from "@/lib/calendar"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"

type TimedLayout = {
  top: number
  height: number
  left: number
  width: number
  zIndex: number
}

type CalendarEventBlockProps = {
  event: CalendarEvent
  variant: "timed" | "all-day" | "month"
  layout?: TimedLayout
  className?: string
}

export function CalendarEventBlock({
  event,
  variant,
  layout,
  className,
}: CalendarEventBlockProps) {
  const timeLabel = formatTimeRange(event.start, event.end, event.allDay)
  const showTime = variant === "timed" && (layout?.height ?? 0) >= 40

  return (
    <Popover>
      <PopoverTrigger
        data-event-tone={event.tone}
        aria-label={`${event.title}, ${timeLabel}`}
        className={cn(
          "relative isolate cursor-pointer overflow-hidden rounded-md text-left outline-none",
          "bg-(--event-bg) text-(--event-fg)",
          "transition-[filter] duration-150 ease-out",
          "hover:brightness-[0.97]",
          "focus-visible:ring-2 focus-visible:ring-ring/50",
          variant === "timed" && "absolute",
          variant === "all-day" && "h-[22px] min-w-0",
          variant === "month" && "h-5 w-full min-w-0",
          className
        )}
        style={
          variant === "timed" && layout
            ? {
                top: layout.top,
                height: layout.height,
                left: `calc(${layout.left * 100}% + 3px)`,
                width: `calc(${layout.width * 100}% - 5px)`,
                zIndex: layout.zIndex,
              }
            : undefined
        }
      >
        <span className="absolute inset-y-0 left-0 w-0.5 rounded-l-md bg-(--event-accent)" />
        <span
          className={cn(
            "flex h-full min-w-0 flex-col pr-1.5 pl-2",
            variant === "timed"
              ? "justify-start gap-0.5 pt-1"
              : "justify-center"
          )}
        >
          <span
            className={cn(
              "truncate font-medium",
              variant === "timed"
                ? "text-xs leading-tight"
                : "text-[11px] leading-none"
            )}
          >
            {event.title}
          </span>
          {showTime ? (
            <span className="truncate text-[10px] leading-tight opacity-70">
              {timeLabel}
            </span>
          ) : null}
        </span>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="right"
        className="w-64 gap-3 p-3 duration-150"
      >
        <PopoverHeader>
          <PopoverTitle className="font-heading text-base leading-tight font-semibold">
            {event.title}
          </PopoverTitle>
          <Badge variant="secondary">{TONE_LABELS[event.tone]}</Badge>
        </PopoverHeader>
        <div className="flex flex-col gap-2 text-sm text-muted-foreground">
          <div className="flex items-start gap-2">
            <ClockIcon className="mt-0.5 size-3.5 shrink-0" />
            <span>{timeLabel}</span>
          </div>
          {event.customer ? (
            <div className="flex items-start gap-2">
              <UserIcon className="mt-0.5 size-3.5 shrink-0" />
              <span>{event.customer}</span>
            </div>
          ) : null}
          {event.location ? (
            <div className="flex items-start gap-2">
              <MapPinIcon className="mt-0.5 size-3.5 shrink-0" />
              <span>{event.location}</span>
            </div>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
