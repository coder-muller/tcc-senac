"use client"

import * as React from "react"
import type { RowSelectionState } from "@tanstack/react-table"

import { hasOwnerRole } from "@/lib/auth/role-can"
import type {
  OrganizationMember,
  UpdateMemberRoleInput,
} from "@/server/organizations/organization-schema"
import {
  ListTable,
  type ListTableProps,
} from "@/components/protected/list/list-table"

import {
  buildMembersColumns,
  membersColumnClassName,
  MembersSkeletonRows,
} from "./members-columns"
import { isProtectedMember } from "./member-row-actions"

export type MembersTableProps = {
  members: OrganizationMember[] | undefined
  isLoading: boolean
  isFetching: boolean
  currentMemberId: string
  currentRole: string
  canUpdateRole: boolean
  canRemove: boolean
  busyMemberIds: ReadonlySet<string>
  isLeaving: boolean
  rowSelection: RowSelectionState
  onRowSelectionChange: React.Dispatch<React.SetStateAction<RowSelectionState>>
  onChangeRole: (
    member: OrganizationMember,
    role: UpdateMemberRoleInput["role"]
  ) => void
  onRemove: (member: OrganizationMember) => void
  onLeave: () => void
  emptyState: React.ReactNode
  rowMotion: ListTableProps<OrganizationMember>["rowMotion"]
  footer: React.ReactNode
}

export function MembersTable({
  members,
  isLoading,
  isFetching,
  currentMemberId,
  currentRole,
  canUpdateRole,
  canRemove,
  busyMemberIds,
  isLeaving,
  rowSelection,
  onRowSelectionChange,
  onChangeRole,
  onRemove,
  onLeave,
  emptyState,
  rowMotion,
  footer,
}: MembersTableProps) {
  const columns = React.useMemo(
    () =>
      buildMembersColumns({
        currentMemberId,
        canUpdateRole,
        canRemove,
        busyMemberIds,
        isLeaving,
        onChangeRole,
        onRemove,
        onLeave,
      }),
    [
      busyMemberIds,
      canRemove,
      canUpdateRole,
      currentMemberId,
      isLeaving,
      onChangeRole,
      onLeave,
      onRemove,
    ]
  )

  const canLeave = !hasOwnerRole(currentRole)
  const showActions = canUpdateRole || canRemove || canLeave

  return (
    <ListTable
      columns={columns}
      data={members}
      getRowId={(member) => member.id}
      isLoading={isLoading}
      isFetching={isFetching}
      rowSelection={rowSelection}
      onRowSelectionChange={onRowSelectionChange}
      enableRowSelection={(row) =>
        canRemove && !isProtectedMember(row.original, currentMemberId)
      }
      columnClassName={membersColumnClassName}
      hiddenColumnIds={showActions ? [] : ["actions"]}
      skeletonRows={<MembersSkeletonRows showActions={showActions} />}
      emptyState={emptyState}
      rowMotion={rowMotion}
      footer={footer}
    />
  )
}
