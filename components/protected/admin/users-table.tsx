"use client"

import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { getInitials } from "@/components/protected/settings/members/utils"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { AdminUserListItem } from "@/server/admin/admin-schema"

import { AdminUserRowActions } from "./user-row-actions"
import { getPlatformRoleLabel } from "./utils"

type AdminUsersTableProps = {
  users: AdminUserListItem[]
  viewerId: string
  onBan: (userId: string, onSuccess: () => void) => void
  onUnban: (userId: string, onSuccess: () => void) => void
  onRevokeSessions: (userId: string, onSuccess: () => void) => void
  onImpersonate: (userId: string, onSuccess: () => void) => void
  onDelete: (userId: string, onSuccess: () => void) => void
  pendingUserId: string | null
  pendingAction: "ban" | "unban" | "revoke" | "impersonate" | "delete" | null
}

export function AdminUsersTable({
  users,
  viewerId,
  onBan,
  onUnban,
  onRevokeSessions,
  onImpersonate,
  onDelete,
  pendingUserId,
  pendingAction,
}: AdminUsersTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="px-4 text-muted-foreground">Usuário</TableHead>
          <TableHead className="px-4 text-muted-foreground">E-mail</TableHead>
          <TableHead className="px-4 text-muted-foreground">Papel</TableHead>
          <TableHead className="px-4 text-muted-foreground">Status</TableHead>
          <TableHead className="px-4 text-muted-foreground">
            Criado em
          </TableHead>
          <TableHead className="w-12 px-4">
            <span className="sr-only">Ações</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => {
          const isSelf = user.id === viewerId
          const createdAt =
            user.createdAt instanceof Date
              ? user.createdAt
              : new Date(user.createdAt)

          return (
            <TableRow key={user.id} className="group/row">
              <TableCell className="px-4 py-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Avatar size="sm">
                    {user.image ? (
                      <AvatarImage src={user.image} alt="" />
                    ) : null}
                    <AvatarFallback className="text-[10px] font-medium">
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {user.name}
                    </span>
                    {isSelf ? (
                      <span className="text-xs text-muted-foreground">
                        Você
                      </span>
                    ) : null}
                  </div>
                </div>
              </TableCell>
              <TableCell className="px-4 py-3">
                <span className="block max-w-56 truncate text-sm text-muted-foreground">
                  {user.email}
                </span>
              </TableCell>
              <TableCell className="px-4 py-3">
                <span className="text-sm">
                  {getPlatformRoleLabel(user.role)}
                </span>
              </TableCell>
              <TableCell className="px-4 py-3">
                <Badge variant={user.banned ? "destructive" : "outline"}>
                  {user.banned ? "Banido" : "Ativo"}
                </Badge>
              </TableCell>
              <TableCell className="px-4 py-3">
                <time
                  dateTime={createdAt.toISOString()}
                  className="text-sm text-muted-foreground"
                >
                  {format(createdAt, "dd/MM/yyyy", { locale: ptBR })}
                </time>
              </TableCell>
              <TableCell className="px-4 py-3 text-right">
                {isSelf ? null : (
                  <AdminUserRowActions
                    user={user}
                    onBan={onBan}
                    onUnban={onUnban}
                    onRevokeSessions={onRevokeSessions}
                    onImpersonate={onImpersonate}
                    onDelete={onDelete}
                    isBanning={
                      pendingAction === "ban" && pendingUserId === user.id
                    }
                    isUnbanning={
                      pendingAction === "unban" && pendingUserId === user.id
                    }
                    isRevokingSessions={
                      pendingAction === "revoke" && pendingUserId === user.id
                    }
                    isImpersonating={
                      pendingAction === "impersonate" &&
                      pendingUserId === user.id
                    }
                    isDeleting={
                      pendingAction === "delete" && pendingUserId === user.id
                    }
                  />
                )}
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
