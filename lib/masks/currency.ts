import { toBRLAmountString } from "@/lib/formatters/currency"

const onlyDigits = (value: string) => value.replace(/\D/g, "")
const limit = (value: string, max: number) => value.slice(0, max)

function formatCentsAsBRLMask(cents: number): string {
  const integerPart = Math.floor(cents / 100)
  const fractionalPart = cents % 100
  const formattedInteger = integerPart
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  return `${formattedInteger},${fractionalPart.toString().padStart(2, "0")}`
}

export function maskBRL(value?: string): string {
  if (!value) return ""
  const digits = limit(onlyDigits(value), 12)
  if (!digits) return ""
  return formatCentsAsBRLMask(parseInt(digits, 10))
}

export function unmaskBRL(value: string): string {
  if (!value) return ""
  const digits = onlyDigits(value)
  if (!digits) return ""
  return toBRLAmountString(parseInt(digits, 10))
}
