const dateOnlyPattern = /^(\d{4})-(\d{2})-(\d{2})$/
const timeOnlyPattern = /^(\d{2}):(\d{2})$/

export function parseDateValue(value: string | null | undefined) {
  if (!value) return null

  const match = dateOnlyPattern.exec(value.trim())
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const parsed = new Date(year, month - 1, day)

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null
  }

  return parsed
}

export function toDateValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function parseTimeValue(value: string | null | undefined) {
  if (!value) return null

  const match = timeOnlyPattern.exec(value.trim())
  if (!match) return null

  const hours = Number(match[1])
  const minutes = Number(match[2])

  if (hours > 23 || minutes > 59) return null

  return { hours, minutes }
}

export function toTimeValue(hours: number, minutes: number) {
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}
