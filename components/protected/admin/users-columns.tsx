"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { format } from "date-fns"

import type { AdminUserListItem } from "@/server/admin/admin-schema"
import { getInitials } from "@/components/protected/settings/members/utils"
import { selectColumnDef } from "@/components/protected/list/list-select-column"
import { listTableFeatures } from "@/components/protected/list/list-table-features"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"

import { AdminUserRowActions } from "./user-row-actions"
import { getPlatformRoleLabel } from "./utils"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  AdminUserListItem
>()

const SKELETON_ROWS = 5

export const usersColumnClassName: Record<string, string> = {
  select: "w-10 pr-0 pl-4",
  user: "min-w-56 md:w-[44%]",
  role: "hidden w-[16%] md:table-cell",
  status: "w-[16%] whitespace-nowrap",
  created: "hidden w-[16%] sm:table-cell whitespace-nowrap",
  actions: "w-14 pr-3 text-right",
}

export type AdminUserPendingAction =
  | "ban"
  | "unban"
  | "verify"
  | "unverify"
  | "renew-trial"
  | "revoke"
  | "delete"
  | null

function getUserStatus(user: AdminUserListItem) {
  if (user.banned) {
    return { label: "Banido", variant: "destructive" as const }
  }

  if (user.verifiedAt) {
    return { label: "Verificado", variant: "outline" as const }
  }

  if (user.trialEndsAt && new Date(user.trialEndsAt) > new Date()) {
    return {
      label: `Teste até ${format(new Date(user.trialEndsAt), "dd/MM")}`,
      variant: "secondary" as const,
    }
  }

  return { label: "Não verificado", variant: "secondary" as const }
}

export type UsersColumnsProps = {
  viewerId: string
  pendingAction: AdminUserPendingAction
  pendingUserId: string | null
  onBan: (userId: string, onSuccess: () => void) => void
  onUnban: (userId: string, onSuccess: () => void) => void
  onVerify: (userId: string, onSuccess: () => void) => void
  onUnverify: (userId: string, onSuccess: () => void) => void
  onRenewTrial: (userId: string, onSuccess: () => void) => void
  onRevokeSessions: (userId: string, onSuccess: () => void) => void
  onDelete: (userId: string, onSuccess: () => void) => void
}

export function buildUsersColumns({
  viewerId,
  pendingAction,
  pendingUserId,
  onBan,
  onUnban,
  onVerify,
  onUnverify,
  onRenewTrial,
  onRevokeSessions,
  onDelete,
}: UsersColumnsProps) {
  return columnHelper.columns([
    columnHelper.display(
      selectColumnDef<AdminUserListItem>({
        canSelect: true,
        allLabel: "Selecionar todos os usuários da página",
        rowLabel: (user) => `Selecionar ${user.name}`,
      })
    ),
    columnHelper.accessor("name", {
      id: "user",
      header: "Usuário",
      cell: ({ row }) => {
        const user = row.original
        const isSelf = user.id === viewerId

        return (
          <div className="flex min-w-0 items-center gap-2">
            <Avatar size="sm">
              {user.image ? <AvatarImage src={user.image} alt="" /> : null}
              <AvatarFallback className="text-[10px] font-medium">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex h-9 min-w-0 flex-col justify-center">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate font-medium text-foreground">
                  {user.name}
                </span>
                {isSelf ? (
                  <Badge variant="secondary" className="shrink-0">
                    Você
                  </Badge>
                ) : null}
              </div>
              <span className="block truncate text-xs text-muted-foreground">
                {user.email}
              </span>
            </div>
          </div>
        )
      },
    }),
    columnHelper.accessor("role", {
      header: "Papel",
      cell: ({ getValue }) => getPlatformRoleLabel(getValue()),
    }),
    columnHelper.display({
      id: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = getUserStatus(row.original)

        return <Badge variant={status.variant}>{status.label}</Badge>
      },
    }),
    columnHelper.accessor("createdAt", {
      id: "created",
      header: "Cadastro",
      cell: ({ getValue }) => {
        const value = getValue()
        const createdAt = value instanceof Date ? value : new Date(value)

        return (
          <time
            dateTime={createdAt.toISOString()}
            className="text-muted-foreground tabular-nums"
          >
            {format(createdAt, "dd/MM/yyyy")}
          </time>
        )
      },
    }),
    columnHelper.display({
      id: "actions",
      cell: ({ row }) => {
        const user = row.original
        const isSelf = user.id === viewerId

        if (isSelf) {
          return null
        }

        return (
          // Shown by default; hidden until hover only where hovering
          // exists, so touch keeps it.
          <span className="inline-flex opacity-100 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0">
            <AdminUserRowActions
              user={user}
              onBan={onBan}
              onUnban={onUnban}
              onVerify={onVerify}
              onUnverify={onUnverify}
              onRenewTrial={onRenewTrial}
              onRevokeSessions={onRevokeSessions}
              onDelete={onDelete}
              isBanning={pendingAction === "ban" && pendingUserId === user.id}
              isUnbanning={
                pendingAction === "unban" && pendingUserId === user.id
              }
              isVerifying={
                pendingAction === "verify" && pendingUserId === user.id
              }
              isUnverifying={
                pendingAction === "unverify" && pendingUserId === user.id
              }
              isRenewingTrial={
                pendingAction === "renew-trial" && pendingUserId === user.id
              }
              isRevokingSessions={
                pendingAction === "revoke" && pendingUserId === user.id
              }
              isDeleting={
                pendingAction === "delete" && pendingUserId === user.id
              }
            />
          </span>
        )
      },
    }),
  ])
}

export function UsersSkeletonRows() {
  return Array.from({ length: SKELETON_ROWS }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={usersColumnClassName.select}>
        <Skeleton className="size-4 rounded-[4px]" />
      </TableCell>
      <TableCell className={usersColumnClassName.user}>
        <div className="flex items-center gap-2">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-3 w-44" />
          </div>
        </div>
      </TableCell>
      <TableCell className={usersColumnClassName.role}>
        <Skeleton className="h-3.5 w-16" />
      </TableCell>
      <TableCell className={usersColumnClassName.status}>
        <Skeleton className="h-3.5 w-14" />
      </TableCell>
      <TableCell className={usersColumnClassName.created}>
        <Skeleton className="h-3.5 w-20" />
      </TableCell>
      <TableCell className={usersColumnClassName.actions} />
    </TableRow>
  ))
}
