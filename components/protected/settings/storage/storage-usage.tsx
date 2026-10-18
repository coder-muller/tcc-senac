import { formatFileSize } from "@/lib/formatters"
import { cn } from "@/lib/utils"

type StorageUsageProps = {
  usedBytes: number
  limitBytes: number
  fileCount: number
}

// Past this share the bar warns before uploads start being refused.
const NEAR_LIMIT_RATIO = 0.9

function formatFileCount(count: number) {
  return count === 1 ? "1 arquivo" : `${count} arquivos`
}

/** Sits in the page header: the figure and how much of the limit it takes. */
export function StorageUsage({
  usedBytes,
  limitBytes,
  fileCount,
}: StorageUsageProps) {
  const ratio = limitBytes > 0 ? usedBytes / limitBytes : 1
  const percent = Math.min(100, Math.round(ratio * 100))
  const isFull = usedBytes >= limitBytes
  const isNearLimit = ratio >= NEAR_LIMIT_RATIO

  return (
    <div className="flex flex-col gap-2 sm:w-60">
      <p className="flex items-baseline justify-between gap-3">
        <span className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatFileSize(usedBytes)}
        </span>
        <span className="text-sm text-muted-foreground tabular-nums">
          de {formatFileSize(limitBytes)}
        </span>
      </p>
      <div
        role="meter"
        aria-label="Espaço usado"
        aria-valuemin={0}
        aria-valuemax={limitBytes}
        aria-valuenow={Math.min(usedBytes, limitBytes)}
        aria-valuetext={`${formatFileSize(usedBytes)} de ${formatFileSize(limitBytes)}`}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full rounded-full bg-primary transition-[width] duration-300 ease-out",
            isNearLimit && "bg-destructive"
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="flex justify-between gap-3 text-sm text-muted-foreground tabular-nums">
        <span>{formatFileCount(fileCount)}</span>
        <span className={cn(isNearLimit && "text-destructive")}>
          {isFull ? "Limite atingido" : `${percent}% usado`}
        </span>
      </p>
    </div>
  )
}
