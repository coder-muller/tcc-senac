import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"

export const SKELETON_ROWS = 5

// Shared with the real table so the rows swap in place once data lands.
// The name takes the widest share and the rest spread by proportion, so
// document and phone sit near the name instead of pinned to the far edge.
// Document and phone leave first on narrow screens; the detail page has them.
export const customersColumnClassName: Record<string, string> = {
  select: "w-10 pr-0 pl-4",
  customer: "min-w-56 md:w-[44%]",
  document: "hidden w-[28%] md:table-cell",
  phone: "hidden w-[28%] sm:table-cell",
  actions: "w-14 pr-3 text-right",
}

export function CustomersSkeletonRows({
  showActions = true,
}: {
  showActions?: boolean
}) {
  return Array.from({ length: SKELETON_ROWS }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={customersColumnClassName.select}>
        <Skeleton className="size-4 rounded-[4px]" />
      </TableCell>
      <TableCell className={customersColumnClassName.customer}>
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-3 w-44" />
        </div>
      </TableCell>
      <TableCell className={customersColumnClassName.document}>
        <Skeleton className="h-3.5 w-32" />
      </TableCell>
      <TableCell className={customersColumnClassName.phone}>
        <Skeleton className="h-3.5 w-28" />
      </TableCell>
      {showActions ? (
        <TableCell className={customersColumnClassName.actions} />
      ) : null}
    </TableRow>
  ))
}
