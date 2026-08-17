import { formatFileSize } from "@/lib/formatters"
import { Card } from "@/components/ui/card"

type StorageUsageCardProps = {
  usedBytes: number
  fileCount: number
}

function formatFileCount(count: number) {
  return count === 1 ? "1 arquivo" : `${count} arquivos`
}

export function StorageUsageCard({
  usedBytes,
  fileCount,
}: StorageUsageCardProps) {
  return (
    <Card size="sm">
      <div className="flex flex-col gap-1 px-(--card-spacing)">
        <p className="text-sm text-muted-foreground">Espaço usado</p>
        <p className="font-heading text-3xl font-semibold tracking-tight tabular-nums">
          {formatFileSize(usedBytes)}
        </p>
        <p className="text-sm text-muted-foreground">
          {formatFileCount(fileCount)} nesta organização
        </p>
      </div>
    </Card>
  )
}
