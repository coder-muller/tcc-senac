import { Skeleton } from "@/components/ui/skeleton"

export function CalendarPageFallback() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-12 items-center gap-2 border-b px-4 md:px-6">
        <Skeleton className="h-8 w-14" />
        <Skeleton className="size-8 rounded-md" />
        <Skeleton className="size-8 rounded-md" />
        <Skeleton className="h-5 w-48" />
      </div>
      <div className="flex-1 bg-muted/20" />
    </div>
  )
}
