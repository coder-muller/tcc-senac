"use client"

import type { ReactNode } from "react"
import { SearchIcon } from "lucide-react"

import type {
  OrganizationMember,
  OrganizationPermissions,
  PaginatedResult,
  UpdateMemberRoleInput,
} from "@/server/organizations/organization-schema"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

import { ListPagination } from "../shared/list-pagination"
import { MemberRow } from "./member-row"

type MembersListProps = {
  members: PaginatedResult<OrganizationMember> | undefined
  permissions: OrganizationPermissions | undefined
  isLoading: boolean
  isFetching: boolean
  error: Error | null
  search: string
  page: number
  limit: number
  hasPreviousPage: boolean
  hasNextPage: boolean
  onSearchChange: (value: string) => void
  onPageChange: (page: number) => void
  onRetry: () => void
  onChangeRole: (memberId: string, role: UpdateMemberRoleInput["role"]) => void
  onRemove: (memberId: string, onSuccess: () => void) => void
  onLeave: (onSuccess: () => void) => void
  isUpdatingRole: boolean
  isRemoving: boolean
  isLeaving: boolean
  headerAction?: ReactNode
}

export function MembersList({
  members,
  permissions,
  isLoading,
  isFetching,
  error,
  search,
  page,
  limit,
  hasPreviousPage,
  hasNextPage,
  onSearchChange,
  onPageChange,
  onRetry,
  onChangeRole,
  onRemove,
  onLeave,
  isUpdatingRole,
  isRemoving,
  isLeaving,
  headerAction,
}: MembersListProps) {
  const showPagination = (members?.total ?? 0) > 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>Membros</CardTitle>
        <CardDescription>
          Pessoas com acesso a esta organização.
        </CardDescription>
        {headerAction ? <CardAction>{headerAction}</CardAction> : null}
      </CardHeader>
      <CardContent>
        <div className="relative">
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            className="pl-8"
            placeholder="Buscar por nome ou e-mail"
            aria-label="Buscar por nome ou e-mail"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>

        <div
          className={cn(
            "transition-opacity duration-150",
            isFetching && !isLoading && "opacity-60"
          )}
        >
          {isLoading ? (
            <MembersListSkeleton />
          ) : error ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <p className="text-sm text-muted-foreground">{error.message}</p>
              <Button variant="outline" size="sm" onClick={onRetry}>
                Tentar novamente
              </Button>
            </div>
          ) : !members || members.data.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {search
                ? "Nenhum membro encontrado"
                : "Nenhum membro nesta organização"}
            </p>
          ) : (
            <ul className="flex flex-col">
              {members.data.map((member, index) => (
                <MemberRow
                  key={member.id}
                  member={member}
                  index={index}
                  permissions={permissions}
                  onChangeRole={onChangeRole}
                  onRemove={onRemove}
                  onLeave={onLeave}
                  isUpdatingRole={isUpdatingRole}
                  isRemoving={isRemoving}
                  isLeaving={isLeaving}
                />
              ))}
            </ul>
          )}
        </div>
      </CardContent>
      {showPagination ? (
        <CardFooter className="w-full border-t">
          <ListPagination
            page={page}
            limit={limit}
            total={members?.total ?? 0}
            hasPreviousPage={hasPreviousPage}
            hasNextPage={hasNextPage}
            onPageChange={onPageChange}
          />
        </CardFooter>
      ) : null}
    </Card>
  )
}

function MembersListSkeleton() {
  return (
    <div className="flex flex-col gap-3 pt-1">
      {[0, 1, 2].map((index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-48" />
          </div>
          <Skeleton className="h-8 w-28" />
        </div>
      ))}
    </div>
  )
}
