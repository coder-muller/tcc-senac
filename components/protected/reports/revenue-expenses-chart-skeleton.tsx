import { Skeleton } from "@/components/ui/skeleton"

/** Lives apart from the chart so the page can show it while recharts loads. */
export function RevenueExpensesPlotSkeleton() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-40" />
        </div>
        <Skeleton className="h-5 w-48" />
      </div>
      <Skeleton className="h-[260px] w-full" />
      <Skeleton className="h-4 w-44" />
    </div>
  )
}
