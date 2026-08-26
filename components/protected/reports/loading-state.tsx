import { Skeleton } from "@/components/ui/skeleton"

export function ReportsStatusCardsSkeleton() {
  return (
    <div className="grid w-full grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border md:grid-cols-3 md:divide-x md:divide-y-0">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="flex min-w-0 flex-col gap-2 px-5 py-4 md:px-6 md:py-5"
        >
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-8 w-36" />
        </div>
      ))}
    </div>
  )
}
