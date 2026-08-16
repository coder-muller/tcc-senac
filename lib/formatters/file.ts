const UNITS = ["B", "KB", "MB", "GB"] as const

export function formatFileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return "0 B"
  }

  if (bytes < 1024) {
    return `${bytes} B`
  }

  let value = bytes
  let unitIndex = 0

  while (value >= 1024 && unitIndex < UNITS.length - 1) {
    value /= 1024
    unitIndex += 1
  }

  const formatted = value >= 10 ? value.toFixed(0) : value.toFixed(1)

  return `${formatted.replace(/\.0$/, "")} ${UNITS[unitIndex]}`
}
