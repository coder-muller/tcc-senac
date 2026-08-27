const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
})

export function toBRLAmountString(cents: number): string {
  const normalized = Math.max(0, Math.trunc(cents))
  const integerPart = Math.floor(normalized / 100)
  const fractionalPart = normalized % 100
  return `${integerPart}.${fractionalPart.toString().padStart(2, "0")}`
}

export function canonicalAmountToCents(value: string): number {
  const trimmed = value.trim()
  if (!trimmed) return 0

  const match = trimmed.match(/^(-)?(\d{1,10})(?:\.(\d{1,2}))?$/)
  if (!match) return 0

  const sign = match[1] === "-" ? -1 : 1
  const integerPart = Number(match[2])
  const fraction = (match[3] ?? "00").padEnd(2, "0").slice(0, 2)
  return sign * (integerPart * 100 + Number(fraction))
}

function parseCanonicalAmountString(value: string): number {
  return canonicalAmountToCents(value) / 100
}

export function formatBRL(amount: string | number): string {
  const value =
    typeof amount === "number"
      ? Number.isFinite(amount)
        ? Math.round(amount * 100) / 100
        : 0
      : parseCanonicalAmountString(amount)

  return brlFormatter.format(value)
}

export function parseBRLAmount(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null

  const normalized = trimmed.replace(/R\$\s?/gi, "").trim()

  if (normalized.includes(",")) {
    const [integerRaw, fractionRaw = ""] = normalized.split(",", 2)
    const integerDigits = integerRaw.replace(/\D/g, "")
    const fractionDigits = fractionRaw.replace(/\D/g, "").slice(0, 2)

    if (!integerDigits && !fractionDigits) return null
    if (integerDigits.length > 10) return null

    const cents =
      Number(integerDigits || "0") * 100 + Number(fractionDigits.padEnd(2, "0"))

    return toBRLAmountString(cents)
  }

  const digits = normalized.replace(/\D/g, "")
  if (!digits) return null

  return toBRLAmountString(parseInt(digits, 10))
}
