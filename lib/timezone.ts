import { toDateValue } from "@/lib/formatters"

/** The organizations are Brazilian; the server session itself runs in UTC. */
export const APP_TIME_ZONE = "America/Sao_Paulo"

const wallClockFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
})

/**
 * The same instant as a Date whose local fields read like a clock on the wall
 * in São Paulo, so `format` and `toDateValue` give the day the user saw.
 */
export function toWallClock(instant: Date) {
  const values: Record<string, number> = {}

  for (const part of wallClockFormatter.formatToParts(instant)) {
    if (part.type !== "literal") values[part.type] = Number(part.value)
  }

  return new Date(
    values.year!,
    values.month! - 1,
    values.day!,
    values.hour!,
    values.minute!,
    values.second!
  )
}

/** Date-only value of the instant's day in São Paulo. */
export function toWallClockDateValue(instant: Date) {
  return toDateValue(toWallClock(instant))
}
