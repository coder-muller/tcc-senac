"use client"

import { format, formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"

import { getAuditActionLabel } from "@/lib/audit/actions"
import type { AuditLogListItem } from "@/server/audit/audit-schema"
import { getInitials } from "@/components/protected/settings/members/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

type AuditLogsTableProps = {
  logs: AuditLogListItem[]
  onSelect: (log: AuditLogListItem) => void
}

function formatWhen(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value)

  return {
    relative: formatDistanceToNow(date, { addSuffix: true, locale: ptBR }),
    absolute: format(date, "dd/MM/yyyy HH:mm:ss", { locale: ptBR }),
  }
}

export function AuditLogsTable({ logs, onSelect }: AuditLogsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="px-4 text-muted-foreground">Quando</TableHead>
          <TableHead className="px-4 text-muted-foreground">Quem</TableHead>
          <TableHead className="px-4 text-muted-foreground">Ação</TableHead>
          <TableHead className="px-4 text-muted-foreground">Alvo</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {logs.map((log) => {
          const when = formatWhen(log.createdAt)

          return (
            <TableRow
              key={log.id}
              className="group/row cursor-pointer"
              tabIndex={0}
              onClick={() => onSelect(log)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault()
                  onSelect(log)
                }
              }}
            >
              <TableCell className="px-4 py-3">
                <time
                  dateTime={
                    log.createdAt instanceof Date
                      ? log.createdAt.toISOString()
                      : String(log.createdAt)
                  }
                  title={when.absolute}
                  className="text-sm text-muted-foreground"
                >
                  {when.relative}
                </time>
              </TableCell>
              <TableCell className="px-4 py-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Avatar size="sm">
                    {log.actorImage ? (
                      <AvatarImage src={log.actorImage} alt="" />
                    ) : null}
                    <AvatarFallback className="text-[10px] font-medium">
                      {getInitials(log.actorName)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate text-sm font-medium">
                    {log.actorName}
                  </span>
                </div>
              </TableCell>
              <TableCell className="px-4 py-3">
                <span className="text-sm">
                  {getAuditActionLabel(log.action)}
                </span>
              </TableCell>
              <TableCell className="px-4 py-3">
                <span className="block max-w-56 truncate text-sm text-muted-foreground">
                  {log.entityLabel || "—"}
                </span>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
