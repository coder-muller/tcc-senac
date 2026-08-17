import { Suspense } from "react"

import { StorageSettings } from "@/components/protected/settings/storage/storage-settings"
import { Skeleton } from "@/components/ui/skeleton"

function StorageSettingsFallback() {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-80 w-full rounded-xl" />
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
