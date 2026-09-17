"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { OrgAvatar } from "@/components/layout/org-avatar"
import { listTableFeatures } from "@/components/protected/list/list-table-features"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"
import type { AdminOrganizationListItem } from "@/server/admin/admin-schema"

import { AdminOrganizationRowActions } from "./organization-row-actions"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  AdminOrganizationListItem
>()

const SKELETON_ROWS = 5

// Shared with the skeleton rows so they swap in place once data lands.
export const organizationsColumnClassName: Record<string, string> = {
  organization: "min-w-56 md:w-[36%]",
  slug: "hidden w-[18%] sm:table-cell",
  members: "w-[16%] whitespace-nowrap text-right",
  created: "hidden w-[18%] md:table-cell whitespace-nowrap",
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
    columnHelper.accessor("name", {
      id: "organization",
      header: "Organização",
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
            <span className="truncate font-medium text-foreground">
              {organization.name}
            </span>
          </div>
        )
      },
    }),
    columnHelper.accessor("slug", {
      header: "Slug",
      cell: ({ getValue }) => (
        <span className="block truncate text-muted-foreground">
          {getValue()}
        </span>
      ),
    }),
    columnHelper.accessor("memberCount", {
      id: "members",
      header: "Membros",
      cell: ({ getValue }) => (
        <span className="tabular-nums">{getValue()}</span>
      ),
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
  return Array.from({ length: SKELETON_ROWS }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={organizationsColumnClassName.organization}>
        <div className="flex items-center gap-2">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="h-3.5 w-36" />
        </div>
      </TableCell>
      <TableCell className={organizationsColumnClassName.slug}>
        <Skeleton className="h-3.5 w-24" />
      </TableCell>
      <TableCell className={organizationsColumnClassName.members}>
        <Skeleton className="ml-auto h-3.5 w-8" />
      </TableCell>
      <TableCell className={organizationsColumnClassName.created}>
        <Skeleton className="h-3.5 w-20" />
      </TableCell>
      <TableCell className={organizationsColumnClassName.actions} />
    </TableRow>
  ))
}
