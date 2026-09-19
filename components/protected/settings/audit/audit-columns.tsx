"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { format, formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"

import {
  auditLevelLabels,
  getAuditActionLabel,
  getAuditActionLevel,
  type AuditLevel,
} from "@/lib/audit/actions"
import { cn } from "@/lib/utils"
import type { AuditLogListItem } from "@/server/audit/audit-schema"
import { getInitials } from "@/components/protected/settings/members/utils"
import { selectColumnDef } from "@/components/protected/list/list-select-column"
import { listTableFeatures } from "@/components/protected/list/list-table-features"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  AuditLogListItem
>()

const SKELETON_ROWS = 5

export const auditColumnClassName: Record<string, string> = {
  select: "w-10 pr-0 pl-4",
  when: "w-[22%] whitespace-nowrap",
  actor: "hidden w-[24%] md:table-cell",
  action: "min-w-40 md:w-[30%]",
  target: "hidden w-[24%] sm:table-cell",
}

// The only hue the palette carries is `destructive`; amber comes from the
// chart scale so dark mode is already covered.
export const auditLevelDotClassName: Record<AuditLevel, string> = {
  low: "bg-muted-foreground/60",
  medium: "bg-chart-4",
  high: "bg-destructive",
}

function toDate(value: Date | string) {
  return value instanceof Date ? value : new Date(value)
}

function dateTimeValue(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value)
}

export type AuditColumnsProps = {
  onOpen: (log: AuditLogListItem) => void
}

export function buildAuditColumns({ onOpen }: AuditColumnsProps) {
  return columnHelper.columns([
    // A log entry is never acted on in bulk; the column keeps the list
    // lined up with the others.
    columnHelper.display(
      selectColumnDef<AuditLogListItem>({
        canSelect: false,
        allLabel: "Selecionar todos os registros da página",
        rowLabel: (log) => `Selecionar ${getAuditActionLabel(log.action)}`,
      })
    ),
    columnHelper.accessor("createdAt", {
      id: "when",
      header: "Quando",
      cell: ({ row }) => {
        const createdAt = row.original.createdAt
        const date = toDate(createdAt)

        return (
          <div className="flex h-9 min-w-0 flex-col justify-center">
            <time
              dateTime={dateTimeValue(createdAt)}
              suppressHydrationWarning
              className="block truncate text-sm"
            >
              {formatDistanceToNow(date, { addSuffix: true, locale: ptBR })}
            </time>
            <span className="block truncate text-xs text-muted-foreground tabular-nums">
              {format(date, "dd/MM/yyyy HH:mm", { locale: ptBR })}
            </span>
          </div>
        )
      },
    }),
    columnHelper.accessor("actorName", {
      id: "actor",
      header: "Quem",
      cell: ({ row }) => {
        const log = row.original

        return (
          <div className="flex min-w-0 items-center gap-2">
            <Avatar size="sm">
              {log.actorImage ? (
                <AvatarImage src={log.actorImage} alt="" />
              ) : null}
              <AvatarFallback className="text-[10px] font-medium">
                {getInitials(log.actorName)}
              </AvatarFallback>
            </Avatar>
            <span className="truncate font-medium">{log.actorName}</span>
          </div>
        )
      },
    }),
    columnHelper.accessor("action", {
      header: "Ação",
      cell: ({ row }) => {
        const log = row.original
        const level = getAuditActionLevel(log.action)

        return (
          <div className="flex h-9 min-w-0 flex-col justify-center">
            <button
              type="button"
              onClick={() => onOpen(log)}
              className="flex min-w-0 items-center gap-1.5 text-left font-medium outline-none focus-visible:underline focus-visible:underline-offset-2"
            >
              <span
                aria-hidden
                className={cn(
                  "size-1.5 shrink-0 rounded-full",
                  auditLevelDotClassName[level]
                )}
              />
              <span className="sr-only">
                Impacto {auditLevelLabels[level].toLowerCase()}:{" "}
              </span>
              <span className="truncate">
                {getAuditActionLabel(log.action)}
              </span>
            </button>
            <span className="block truncate text-xs text-muted-foreground md:hidden">
              {log.actorName}
            </span>
          </div>
        )
      },
    }),
    columnHelper.accessor("entityLabel", {
      id: "target",
      header: "Alvo",
      cell: ({ getValue }) => (
        <span className="truncate text-muted-foreground">
          {getValue() || "—"}
        </span>
      ),
    }),
  ])
}

export function AuditSkeletonRows() {
  return Array.from({ length: SKELETON_ROWS }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={auditColumnClassName.select}>
        <Skeleton className="size-4 rounded-[4px]" />
      </TableCell>
      <TableCell className={auditColumnClassName.when}>
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-3 w-28" />
        </div>
      </TableCell>
      <TableCell className={auditColumnClassName.actor}>
        <div className="flex items-center gap-2">
          <Skeleton className="size-6 rounded-full" />
          <Skeleton className="h-3.5 w-28" />
        </div>
      </TableCell>
      <TableCell className={auditColumnClassName.action}>
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-3 w-24 md:hidden" />
        </div>
      </TableCell>
      <TableCell className={auditColumnClassName.target}>
        <Skeleton className="h-3.5 w-28" />
      </TableCell>
    </TableRow>
  ))
}
