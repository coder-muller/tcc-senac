"use client"

import * as React from "react"

import type { AdminUserListItem } from "@/server/admin/admin-schema"
import { ListTable } from "@/components/protected/list/list-table"

import {
  UsersSkeletonRows,
  buildUsersColumns,
  usersColumnClassName,
} from "./users-columns"

export type AdminUsersTableProps = {
  users: AdminUserListItem[] | undefined
  isLoading: boolean
  isFetching: boolean
  viewerId: string
  pendingAction: "ban" | "unban" | "revoke" | "delete" | null
  pendingUserId: string | null
  onBan: (userId: string, onSuccess: () => void) => void
  onUnban: (userId: string, onSuccess: () => void) => void
  onRevokeSessions: (userId: string, onSuccess: () => void) => void
  onDelete: (userId: string, onSuccess: () => void) => void
  emptyState: React.ReactNode
}

export function AdminUsersTable({
  users,
  isLoading,
  isFetching,
  viewerId,
  pendingAction,
  pendingUserId,
  onBan,
  onUnban,
  onRevokeSessions,
  onDelete,
  emptyState,
}: AdminUsersTableProps) {
  const columns = React.useMemo(
    () =>
      buildUsersColumns({
        viewerId,
        pendingAction,
        pendingUserId,
        onBan,
        onUnban,
        onRevokeSessions,
        onDelete,
      }),
    [
      viewerId,
      pendingAction,
      pendingUserId,
      onBan,
      onUnban,
      onRevokeSessions,
      onDelete,
    ]
  )

  return (
    <ListTable
      columns={columns}
      data={users}
      getRowId={(user) => user.id}
      isLoading={isLoading}
      isFetching={isFetching}
      rowSelection={{}}
      onRowSelectionChange={() => {}}
      enableRowSelection={false}
      columnClassName={usersColumnClassName}
      skeletonRows={<UsersSkeletonRows />}
      emptyState={emptyState}
    />
  )
}
