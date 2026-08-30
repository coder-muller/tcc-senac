import { parseDateValue, parseTimeValue } from "@/lib/formatters"

export const IMPORT_TIME_ZONE = "America/Sao_Paulo"

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: IMPORT_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
})

type ZonedParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

function getZonedParts(instant: Date): ZonedParts | null {
  const parts = dateTimeFormatter.formatToParts(instant)
  const values: Record<string, string> = {}

  for (const part of parts) {
    if (part.type !== "literal") {
      values[part.type] = part.value
    }
  }

  const year = Number(values.year)
  const month = Number(values.month)
  const day = Number(values.day)
  const hour = Number(values.hour)
  const minute = Number(values.minute)
  const second = Number(values.second)

  if (
    [year, month, day, hour, minute, second].some((value) =>
      Number.isNaN(value)
    )
  ) {
    return null
  }

  return { year, month, day, hour, minute, second }
}

function zonedOffsetMs(instant: Date) {
  const parts = getZonedParts(instant)

  if (!parts) return null

  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  )

  return asUtc - instant.getTime()
}

export function zonedDateTimeToUtc(date: string, time: string): Date | null {
  if (!parseDateValue(date)) return null

  const parsedTime = parseTimeValue(time)

  if (!parsedTime) return null

  const [year, month, day] = date.split("-").map(Number)
  const utcGuess = Date.UTC(
    year,
    month - 1,
    day,
    parsedTime.hours,
    parsedTime.minutes,
    0
  )

  const firstOffset = zonedOffsetMs(new Date(utcGuess))

  if (firstOffset === null) return null

  let instant = new Date(utcGuess - firstOffset)
  const secondOffset = zonedOffsetMs(instant)

  if (secondOffset === null) return null

  instant = new Date(utcGuess - secondOffset)

  const parts = getZonedParts(instant)

  if (
    !parts ||
    parts.year !== year ||
    parts.month !== month ||
    parts.day !== day ||
    parts.hour !== parsedTime.hours ||
    parts.minute !== parsedTime.minutes ||
    parts.second !== 0
  ) {
    return null
  }

  return instant
}

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/
const isoWithOffsetPattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/
const isoLocalPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/

export function parseImportInstant(value: string): Date | null {
  const trimmed = value.trim()

  if (dateOnlyPattern.test(trimmed)) {
    return zonedDateTimeToUtc(trimmed, "00:00")
  }

  if (isoWithOffsetPattern.test(trimmed)) {
    const parsed = new Date(trimmed)
    return Number.isNaN(parsed.getTime()) ? null : parsed
  }

  if (isoLocalPattern.test(trimmed)) {
    const [date, timePart] = trimmed.split("T")
    const time = timePart.slice(0, 5)
    return zonedDateTimeToUtc(date, time)
  }

  return null
}
