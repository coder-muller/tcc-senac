import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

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

function FinancesTableSkeleton() {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="px-4 text-muted-foreground">
            Transação
          </TableHead>
          <TableHead className="px-4 text-muted-foreground">Método</TableHead>
          <TableHead className="px-4 text-muted-foreground">Data</TableHead>
          <TableHead className="px-4 text-right text-muted-foreground">
            Valor
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: 5 }).map((_, index) => (
          <TableRow key={index} className="hover:bg-transparent">
            <TableCell className="px-4 py-3">
              <div className="flex items-center gap-3">
                <Skeleton className="size-8 rounded-md" />
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            </TableCell>
            <TableCell className="px-4 py-3">
              <Skeleton className="h-4 w-24" />
            </TableCell>
            <TableCell className="px-4 py-3">
              <Skeleton className="h-4 w-16" />
            </TableCell>
            <TableCell className="px-4 py-3">
              <Skeleton className="ml-auto h-4 w-24" />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function FinancesListSkeleton() {
  return (
    <div className="flex flex-col">
      <div className="border-b px-4 py-2">
        <Skeleton className="h-3 w-12" />
      </div>
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0"
        >
          <Skeleton className="size-8 rounded-md" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  )
}

export function FinancesLoadingState() {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="hidden md:block">
        <FinancesTableSkeleton />
      </div>
      <div className="md:hidden">
        <FinancesListSkeleton />
      </div>
    </div>
  )
}
