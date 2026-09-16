import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"

export function FinancesSummaryBalanceSkeleton() {
  return <Skeleton className="h-8 w-40 md:h-9 md:w-52" />
}

export function FinancesSummaryStatsSkeleton() {
  return (
    <>
      <Separator className="my-4" />
      <div className="grid grid-cols-2 gap-4">
        {Array.from({ length: 2 }).map((_, index) => (
          <div key={index} className="flex flex-col gap-2">
            <Skeleton className="h-3 w-16" />
            <div className="flex items-center gap-2">
              <Skeleton className="size-8 rounded-md" />
              <Skeleton className="h-5 w-24 md:w-32" />
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

export function FinancesSummarySkeleton() {
  return (
    <div className="flex flex-col gap-1">
      <Skeleton className="h-8 w-20" />
      <FinancesSummaryBalanceSkeleton />
      <FinancesSummaryStatsSkeleton />
    </div>
  )
}
