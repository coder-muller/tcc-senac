import { formatFileSize } from "@/lib/formatters"

type StorageUsageProps = {
  usedBytes: number
  fileCount: number
}

function formatFileCount(count: number) {
  return count === 1 ? "em 1 arquivo" : `em ${count} arquivos`
}

/** Sits in the page header: one figure, so it needs no card of its own. */
export function StorageUsage({ usedBytes, fileCount }: StorageUsageProps) {
  return (
    <p className="flex flex-col sm:items-end">
      <span className="text-2xl font-semibold tracking-tight tabular-nums">
        {formatFileSize(usedBytes)}
      </span>
      <span className="text-sm text-muted-foreground tabular-nums">
        {formatFileCount(fileCount)}
      </span>
    </p>
  )
}
