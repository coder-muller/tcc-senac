"use client"

import { UsersIcon } from "lucide-react"

import type {
  OrganizationMember,
  OrganizationPermissions,
  PaginatedResult,
  UpdateMemberRoleInput,
} from "@/server/organizations/organization-schema"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

import { ListEmptyState } from "../shared/list-empty-state"
import { ListErrorState } from "../shared/list-error-state"
import { MemberRow } from "./member-row"

type MembersListProps = {
  members: PaginatedResult<OrganizationMember> | undefined
  permissions: OrganizationPermissions | undefined
  isLoading: boolean
  isFetching: boolean
  isFetchingNextPage: boolean
  error: Error | null
  hasNextPage: boolean
  onLoadMore: () => void
  onRetry: () => void
  onChangeRole: (memberId: string, role: UpdateMemberRoleInput["role"]) => void
  onRemove: (memberId: string, onSuccess: () => void) => void
  onLeave: (onSuccess: () => void) => void
  isUpdatingRole: boolean
  isRemoving: boolean
  isLeaving: boolean
}

export function MembersList({
  members,
  permissions,
  isLoading,
  isFetching,
  isFetchingNextPage,
  error,
  hasNextPage,
  onLoadMore,
  onRetry,
  onChangeRole,
  onRemove,
  onLeave,
  isUpdatingRole,
  isRemoving,
  isLeaving,
}: MembersListProps) {
  const isRefetching = isFetching && !isLoading && !isFetchingNextPage

  return (
    <Card size="sm">
      <CardContent>
        <div
          className={cn(
            "transition-opacity duration-150",
            isRefetching && "opacity-60"
          )}
        >
          {isLoading ? (
            <MembersListSkeleton />
          ) : error ? (
            <ListErrorState
              title="Ocorreu um erro ao carregar os membros"
              onRetry={onRetry}
            />
          ) : !members || members.data.length === 0 ? (
            <ListEmptyState
              icon={UsersIcon}
              title="Nenhum membro encontrado"
              description="Convide pessoas para colaborar nesta organização."
            />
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
      {hasNextPage ? (
        <CardFooter className="w-full justify-center border-t">
          <Button
            variant="outline"
            disabled={isFetchingNextPage}
            onClick={onLoadMore}
          >
            {isFetchingNextPage ? <Spinner /> : null}
            {isFetchingNextPage ? "Carregando..." : "Carregar mais"}
          </Button>
        </CardFooter>
      ) : null}
    </Card>
  )
}

function MembersListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {[0, 1, 2].map((index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-48" />
          </div>
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  )
}
