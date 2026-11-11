"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { format } from "date-fns"

import { cn } from "@/lib/utils"
import type {
  OrganizationMember,
  UpdateMemberRoleInput,
} from "@/server/organizations/organization-schema"
import { SkeletonRowMenu } from "@/components/protected/list/row-menu"
import { selectColumnDef } from "@/components/protected/list/list-select-column"
import { listTableFeatures } from "@/components/protected/list/list-table-features"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"

import { getMemberRowActionFlags, MemberRowActions } from "./member-row-actions"
import { getInitials, getRoleLabel } from "./utils"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  OrganizationMember
>()

const SKELETON_ROWS = 6

// Varied bar widths, so the skeleton doesn't read as a grid of clones.
const SKELETON_NAME_WIDTHS = ["w-36", "w-28", "w-40", "w-32", "w-24", "w-36"]
const SKELETON_EMAIL_WIDTHS = ["w-44", "w-36", "w-48", "w-40", "w-32", "w-44"]

export const membersColumnClassName: Record<string, string> = {
  select: "w-10 pr-0 pl-4",
  member: "min-w-56 md:w-[52%]",
  role: "w-[18%] whitespace-nowrap",
  joined: "hidden w-[18%] sm:table-cell whitespace-nowrap",
  actions: "w-14 pr-3 text-right",
}

function formatJoinedOn(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value)

  if (Number.isNaN(date.getTime())) {
    return null
  }

  return {
    iso: date.toISOString(),
    label: format(date, "dd/MM/yyyy"),
  }
}

export type MembersColumnsProps = {
  currentMemberId: string
  canUpdateRole: boolean
  canRemove: boolean
  busyMemberIds: ReadonlySet<string>
  isLeaving: boolean
  onChangeRole: (
    member: OrganizationMember,
    role: UpdateMemberRoleInput["role"]
  ) => void
  onRemove: (member: OrganizationMember) => void
  onLeave: () => void
}

export function buildMembersColumns({
  currentMemberId,
  canUpdateRole,
  canRemove,
  busyMemberIds,
  isLeaving,
  onChangeRole,
  onRemove,
  onLeave,
}: MembersColumnsProps) {
  return columnHelper.columns([
    columnHelper.display(
      selectColumnDef<OrganizationMember>({
        canSelect: canRemove,
        allLabel: "Selecionar todos os membros carregados",
        rowLabel: (member) => `Selecionar ${member.user.name}`,
      })
    ),
    columnHelper.accessor((member) => member.user.name, {
      id: "member",
      header: "Membro",
      cell: ({ row }) => {
        const member = row.original
        const isSelf = member.id === currentMemberId

        return (
          <div className="flex min-w-0 items-center gap-3">
            <Avatar>
              {member.user.image ? (
                <AvatarImage src={member.user.image} alt={member.user.name} />
              ) : null}
              <AvatarFallback>{getInitials(member.user.name)}</AvatarFallback>
            </Avatar>
            <div className="flex h-9 min-w-0 flex-col justify-center">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate font-medium text-foreground">
                  {member.user.name}
                </span>
                {isSelf ? (
                  <Badge variant="secondary" className="shrink-0">
                    Você
                  </Badge>
                ) : null}
              </div>
              <span className="block truncate text-xs text-muted-foreground">
                {member.user.email}
              </span>
            </div>
          </div>
        )
      },
    }),
    columnHelper.accessor("role", {
      header: "Papel",
      cell: ({ getValue }) => (
        <Badge variant="outline">{getRoleLabel(getValue())}</Badge>
      ),
    }),
    columnHelper.accessor("createdAt", {
      id: "joined",
      header: "Entrou em",
      cell: ({ getValue }) => {
        const joined = formatJoinedOn(getValue())

        if (!joined) {
          return <span className="text-muted-foreground">—</span>
        }

        return (
          <time
            dateTime={joined.iso}
            className="text-muted-foreground tabular-nums"
          >
            {joined.label}
          </time>
        )
      },
    }),
    columnHelper.display({
      id: "actions",
      cell: ({ row }) => {
        const member = row.original
        const flags = getMemberRowActionFlags({
          member,
          currentMemberId,
          canUpdateRole,
          canRemoveMember: canRemove,
        })

        if (!flags.canChangeRole && !flags.canRemove && !flags.canLeave) {
          return null
        }

        return (
          <span className="inline-flex opacity-100 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0">
            <MemberRowActions
              member={member}
              currentMemberId={currentMemberId}
              canUpdateRole={canUpdateRole}
              canRemoveMember={canRemove}
              isBusy={busyMemberIds.has(member.id)}
              isLeaving={isLeaving && member.id === currentMemberId}
              onChangeRole={(role) => onChangeRole(member, role)}
              onRemove={() => onRemove(member)}
              onLeave={onLeave}
            />
          </span>
        )
      },
    }),
  ])
}

export function MembersSkeletonRows({
  showActions = true,
}: {
  showActions?: boolean
}) {
  return Array.from({ length: SKELETON_ROWS }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={cn("py-3", membersColumnClassName.select)}>
        <Skeleton className="size-4 rounded-[4px]" />
      </TableCell>
      <TableCell className={cn("py-3", membersColumnClassName.member)}>
        <div className="flex min-w-0 items-center gap-3">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <div className="flex h-9 flex-col justify-center gap-1.5">
            <Skeleton
              className={cn("h-3.5", SKELETON_NAME_WIDTHS[index % 6])}
            />
            <Skeleton className={cn("h-3", SKELETON_EMAIL_WIDTHS[index % 6])} />
          </div>
        </div>
      </TableCell>
      <TableCell className={cn("py-3", membersColumnClassName.role)}>
        <Skeleton className="h-5 w-20 rounded-full" />
      </TableCell>
      <TableCell className={cn("py-3", membersColumnClassName.joined)}>
        <Skeleton className="h-3.5 w-20" />
      </TableCell>
      <TableCell
        className={cn(
          "py-3",
          membersColumnClassName.actions,
          !showActions && "hidden"
        )}
      >
        <SkeletonRowMenu />
      </TableCell>
    </TableRow>
  ))
}
