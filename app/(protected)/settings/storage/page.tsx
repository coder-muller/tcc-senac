import { Suspense } from "react"

import { StorageSettings } from "@/components/protected/settings/storage/storage-settings"
import { StorageTableSkeleton } from "@/components/protected/settings/storage/storage-table-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

function StorageSettingsFallback() {
  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex items-end justify-between gap-3 border-b pb-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-6 w-80 max-w-full" />
        </div>
        <Skeleton className="h-16 w-60 max-sm:hidden" />
      </div>
      <StorageTableSkeleton />
    </div>
  )
}

export default function StorageSettingsPage() {
  return (
    <Suspense fallback={<StorageSettingsFallback />}>
      <StorageSettings />
    </Suspense>
  )
}
