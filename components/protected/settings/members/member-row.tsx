"use client"

import type { CSSProperties } from "react"

import { hasOwnerRole } from "@/lib/auth/role-can"
import type {
  OrganizationMember,
  OrganizationPermissions,
  UpdateMemberRoleInput,
} from "@/server/organizations/organization-schema"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { MemberRowActions } from "./member-row-actions"
import { assignableRoles, getInitials, getRoleLabel } from "./utils"

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" })

type MemberRowProps = {
  member: OrganizationMember
  index: number
  permissions: OrganizationPermissions | undefined
  onChangeRole: (memberId: string, role: UpdateMemberRoleInput["role"]) => void
  onRemove: (memberId: string, onSuccess: () => void) => void
  onLeave: (onSuccess: () => void) => void
  isUpdatingRole: boolean
  isRemoving: boolean
  isLeaving: boolean
}

export function MemberRow({
  member,
  index,
  permissions,
  onChangeRole,
  onRemove,
  onLeave,
  isUpdatingRole,
  isRemoving,
  isLeaving,
}: MemberRowProps) {
  const isSelf = member.id === permissions?.currentMemberId
  const isOwner = hasOwnerRole(member.role)
  const canChangeRole = Boolean(
    permissions?.canUpdateRole && !isOwner && !isSelf
  )

  return (
    <li
      className="flex list-enter items-center gap-3 border-b py-3 first:pt-0 last:border-b-0 last:pb-0"
      style={{ "--enter-index": index } as CSSProperties}
    >
      <Avatar>
        <AvatarImage
          src={member.user.image ?? undefined}
          alt={member.user.name}
        />
        <AvatarFallback>{getInitials(member.user.name)}</AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium">{member.user.name}</p>
          {isSelf ? (
            <span className="shrink-0 text-xs text-muted-foreground">Você</span>
          ) : null}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {member.user.email}
        </p>
      </div>

      <div className="flex shrink-0 items-center justify-end">
        {canChangeRole ? (
          <Select
            items={assignableRoles}
            value={member.role}
            onValueChange={(value) => {
              if (value !== "admin" && value !== "member") return
              if (value === member.role) return
              onChangeRole(member.id, value)
            }}
            disabled={isUpdatingRole}
          >
            <SelectTrigger
              size="sm"
              aria-label={`Papel de ${member.user.name}`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} align="end">
              <SelectGroup>
                {assignableRoles.map((role) => (
                  <SelectItem key={role.value} value={role.value}>
                    {role.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        ) : (
          <span className="text-sm text-muted-foreground">
            {getRoleLabel(member.role)}
          </span>
        )}
      </div>

      <span className="hidden w-24 shrink-0 text-right text-xs text-muted-foreground tabular-nums sm:block">
        {dateFormatter.format(new Date(member.createdAt))}
      </span>

      <div className="flex size-8 shrink-0 items-center justify-center">
        {permissions ? (
          <MemberRowActions
            member={member}
            permissions={permissions}
            onRemove={onRemove}
            onLeave={onLeave}
            isRemoving={isRemoving}
            isLeaving={isLeaving}
          />
        ) : null}
      </div>
    </li>
  )
}
