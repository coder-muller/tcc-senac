import { Skeleton } from "@/components/ui/skeleton"

export function ReportsStatusCardsSkeleton() {
  return (
    <div className="grid w-full grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="flex min-w-0 flex-col gap-3 rounded-xl border px-5 py-4"
        >
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-8 w-36" />
        </div>
      ))}
    </div>
  )
}
