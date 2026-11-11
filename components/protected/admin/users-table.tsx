"use client"

import * as React from "react"
import type { RowSelectionState } from "@tanstack/react-table"

import type { AdminUserListItem } from "@/server/admin/admin-schema"
import { ListTable } from "@/components/protected/list/list-table"
import type { RowMotion } from "@/components/protected/list/use-row-motion"

import {
  UsersSkeletonRows,
  buildUsersColumns,
  usersColumnClassName,
  type AdminUserPendingAction,
} from "./users-columns"

export type AdminUsersTableProps = {
  users: AdminUserListItem[] | undefined
  isLoading: boolean
  isFetching: boolean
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
  rowSelection: RowSelectionState
  onRowSelectionChange: React.Dispatch<React.SetStateAction<RowSelectionState>>
  emptyState: React.ReactNode
  rowMotion: { motionOf: (id: string) => RowMotion | undefined }
  footer?: React.ReactNode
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
  onVerify,
  onUnverify,
  onRenewTrial,
  onRevokeSessions,
  onDelete,
  rowSelection,
  onRowSelectionChange,
  emptyState,
  rowMotion,
  footer,
}: AdminUsersTableProps) {
  const columns = React.useMemo(
    () =>
      buildUsersColumns({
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
      }),
    [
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
    ]
  )

  return (
    <ListTable
      columns={columns}
      data={users}
      getRowId={(user) => user.id}
      isLoading={isLoading}
      isFetching={isFetching}
      rowSelection={rowSelection}
      onRowSelectionChange={onRowSelectionChange}
      // Nothing in the toolbar can act on the viewer, so their own row
      // never takes a checkbox.
      enableRowSelection={(row) => row.original.id !== viewerId}
      columnClassName={usersColumnClassName}
      skeletonRows={<UsersSkeletonRows />}
      emptyState={emptyState}
      rowMotion={rowMotion}
      footer={footer}
    />
  )
}
