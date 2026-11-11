import { SkeletonRowMenu } from "@/components/protected/list/row-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"

export const SKELETON_ROWS = 6

// Shared with the real table (header, body and skeleton cells) so the rows
// swap in place once data lands. The name takes the widest share and the rest
// spread by proportion, so document and phone sit near the name instead of
// pinned to the far edge. Document and phone leave first on narrow screens;
// the detail page has them.
export const customersColumnClassName: Record<string, string> = {
  select: "w-10 pr-0 pl-4",
  customer: "min-w-56 md:w-[44%]",
  document: "hidden w-[28%] md:table-cell",
  phone: "hidden w-[28%] sm:table-cell",
  actions: "w-14 pr-3 text-right",
}

// Varied bar widths so the placeholder doesn't read as a stamped pattern.
const NAME_WIDTHS = ["w-36", "w-28", "w-40", "w-32", "w-44", "w-24"]
const EMAIL_WIDTHS = ["w-44", "w-36", "w-48", "w-40", "w-32", "w-44"]
const DOCUMENT_WIDTHS = ["w-32", "w-28", "w-32", "w-36", "w-28", "w-32"]
const PHONE_WIDTHS = ["w-28", "w-32", "w-28", "w-24", "w-32", "w-28"]

export function CustomersSkeletonRows({
  showActions = true,
}: {
  showActions?: boolean
}) {
  return Array.from({ length: SKELETON_ROWS }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={`py-3 ${customersColumnClassName.select}`}>
        <Skeleton className="size-4 rounded-[4px]" />
      </TableCell>
      <TableCell className={`py-3 ${customersColumnClassName.customer}`}>
        <div className="flex h-9 flex-col justify-center gap-1.5">
          <Skeleton className={`h-3.5 ${NAME_WIDTHS[index]}`} />
          <Skeleton className={`h-3 ${EMAIL_WIDTHS[index]}`} />
        </div>
      </TableCell>
      <TableCell className={`py-3 ${customersColumnClassName.document}`}>
        <Skeleton className={`h-3.5 ${DOCUMENT_WIDTHS[index]}`} />
      </TableCell>
      <TableCell className={`py-3 ${customersColumnClassName.phone}`}>
        <Skeleton className={`h-3.5 ${PHONE_WIDTHS[index]}`} />
      </TableCell>
      {showActions ? (
        <TableCell className={`py-3 ${customersColumnClassName.actions}`}>
          <SkeletonRowMenu />
        </TableCell>
      ) : null}
    </TableRow>
  ))
}
