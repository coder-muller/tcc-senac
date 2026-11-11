"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { OrgAvatar } from "@/components/layout/org-avatar"
import { selectColumnDef } from "@/components/protected/list/list-select-column"
import { listTableFeatures } from "@/components/protected/list/list-table-features"
import { SkeletonRowMenu } from "@/components/protected/list/row-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { formatFileSize } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { TableCell, TableRow } from "@/components/ui/table"
import type { AdminOrganizationListItem } from "@/server/admin/admin-schema"

import { AdminOrganizationRowActions } from "./organization-row-actions"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  AdminOrganizationListItem
>()

// Bar widths of the skeleton rows, varied so they do not read as a grid.
const skeletonRows = [
  { name: "w-36", slug: "w-24", storage: "w-28" },
  { name: "w-28", slug: "w-20", storage: "w-32" },
  { name: "w-32", slug: "w-28", storage: "w-24" },
  { name: "w-40", slug: "w-24", storage: "w-28" },
  { name: "w-24", slug: "w-16", storage: "w-32" },
  { name: "w-32", slug: "w-20", storage: "w-24" },
]

// Shared with the skeleton rows so they swap in place once data lands.
export const organizationsColumnClassName: Record<string, string> = {
  select: "w-10 pr-0 pl-4",
  organization: "min-w-56 md:w-[40%]",
  members: "w-[12%] whitespace-nowrap text-right",
  storage: "hidden w-[22%] md:table-cell whitespace-nowrap",
  created: "hidden w-[16%] sm:table-cell whitespace-nowrap",
  actions: "w-14 pr-3 text-right",
}

export type OrganizationsColumnsProps = {
  onDelete: (organizationId: string, onSuccess: () => void) => void
  deletingOrganizationId: string | null
}

export function buildOrganizationsColumns({
  onDelete,
  deletingOrganizationId,
}: OrganizationsColumnsProps) {
  return columnHelper.columns([
    columnHelper.display(
      selectColumnDef<AdminOrganizationListItem>({
        canSelect: true,
        allLabel: "Selecionar todas as empresas carregadas",
        rowLabel: (organization) => `Selecionar ${organization.name}`,
      })
    ),
    columnHelper.accessor("name", {
      id: "organization",
      header: "Empresa",
      cell: ({ row }) => {
        const organization = row.original

        return (
          <div className="flex min-w-0 items-center gap-2">
            <OrgAvatar
              org={{
                id: organization.id,
                name: organization.name,
                slug: organization.slug,
                logo: organization.logo,
              }}
              className="size-8 after:rounded-full"
            />
            <div className="flex h-9 min-w-0 flex-col justify-center">
              <span className="truncate font-medium text-foreground">
                {organization.name}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {organization.slug}
              </span>
            </div>
          </div>
        )
      },
    }),
    columnHelper.accessor("memberCount", {
      id: "members",
      header: "Membros",
      cell: ({ getValue }) => (
        <span className="tabular-nums">{getValue()}</span>
      ),
    }),
    columnHelper.accessor("usedBytes", {
      id: "storage",
      header: "Armazenamento",
      cell: ({ row }) => {
        const { usedBytes, storageLimitBytes } = row.original
        const isFull = usedBytes >= storageLimitBytes

        return (
          <span className="tabular-nums">
            <span className={cn(isFull && "text-destructive")}>
              {formatFileSize(usedBytes)}
            </span>
            <span className="text-muted-foreground">
              {" "}
              de {formatFileSize(storageLimitBytes)}
            </span>
          </span>
        )
      },
    }),
    columnHelper.accessor("createdAt", {
      id: "created",
      header: "Criada em",
      cell: ({ getValue }) => {
        const createdAt = getValue()
        const date = createdAt instanceof Date ? createdAt : new Date(createdAt)

        return (
          <time
            dateTime={date.toISOString()}
            className="text-muted-foreground tabular-nums"
          >
            {format(date, "dd/MM/yyyy", { locale: ptBR })}
          </time>
        )
      },
    }),
    columnHelper.display({
      id: "actions",
      cell: ({ row }) => {
        const organization = row.original

        return (
          // Shown by default; hidden until hover only where hovering
          // exists, so touch keeps it.
          <span className="inline-flex opacity-100 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0">
            <AdminOrganizationRowActions
              organization={organization}
              onDelete={onDelete}
              isDeleting={deletingOrganizationId === organization.id}
            />
          </span>
        )
      },
    }),
  ])
}

export function OrganizationsSkeletonRows() {
  // Same padding as the real cells (`ListTable` adds `py-3`).
  const cell = (id: string) => cn("py-3", organizationsColumnClassName[id])

  return skeletonRows.map((widths, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={cell("select")}>
        <Skeleton className="size-4 rounded-[4px]" />
      </TableCell>
      <TableCell className={cell("organization")}>
        <div className="flex items-center gap-2">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex h-9 flex-col justify-center gap-1.5">
            <Skeleton className={cn("h-3.5", widths.name)} />
            <Skeleton className={cn("h-3", widths.slug)} />
          </div>
        </div>
      </TableCell>
      <TableCell className={cell("members")}>
        <Skeleton className="ml-auto h-3.5 w-8" />
      </TableCell>
      <TableCell className={cell("storage")}>
        <Skeleton className={cn("h-3.5", widths.storage)} />
      </TableCell>
      <TableCell className={cell("created")}>
        <Skeleton className="h-3.5 w-20" />
      </TableCell>
      <TableCell className={cell("actions")}>
        <SkeletonRowMenu />
      </TableCell>
    </TableRow>
  ))
}
