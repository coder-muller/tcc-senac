const isoDateTimePattern =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?$/
const dateOnlyPattern = /^(\d{4})-(\d{2})-(\d{2})$/

export function formatAuditValue(value: unknown): string {
  if (value == null || value === "") {
    return "—"
  }

  if (typeof value === "boolean") {
    return value ? "Sim" : "Não"
  }

  if (typeof value === "number") {
    return String(value)
  }

  if (typeof value === "string") {
    const dateOnly = dateOnlyPattern.exec(value)

    if (dateOnly) {
      const year = Number(dateOnly[1])
      const month = Number(dateOnly[2])
      const day = Number(dateOnly[3])

      return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(
        new Date(year, month - 1, day)
      )
    }

    if (isoDateTimePattern.test(value)) {
      const parsed = new Date(value)

      if (!Number.isNaN(parsed.getTime())) {
        return new Intl.DateTimeFormat("pt-BR", {
          dateStyle: "short",
          timeStyle: "medium",
        }).format(parsed)
      }
    }

    return value
  }

  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}
