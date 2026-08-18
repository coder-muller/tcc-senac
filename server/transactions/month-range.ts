const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

function getDaysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28
  }

  return DAYS_IN_MONTH[month - 1] ?? 31
}

export function getMonthDateRange(month: string): {
  start: string
  end: string
} {
  const [yearStr, monthStr] = month.split("-")
  const year = Number(yearStr)
  const monthNumber = Number(monthStr)
  const daysInMonth = getDaysInMonth(year, monthNumber)

  return {
    start: `${yearStr}-${monthStr}-01`,
    end: `${yearStr}-${monthStr}-${String(daysInMonth).padStart(2, "0")}`,
  }
}
