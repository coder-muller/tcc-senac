"use client"

import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { OrgAvatar } from "@/components/layout/org-avatar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { AdminOrganizationListItem } from "@/server/admin/admin-schema"

import { AdminOrganizationRowActions } from "./organization-row-actions"

type AdminOrganizationsTableProps = {
  organizations: AdminOrganizationListItem[]
  onDelete: (organizationId: string, onSuccess: () => void) => void
  deletingOrganizationId: string | null
}

export function AdminOrganizationsTable({
  organizations,
  onDelete,
  deletingOrganizationId,
}: AdminOrganizationsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="px-4 text-muted-foreground">
            Organização
          </TableHead>
          <TableHead className="px-4 text-muted-foreground">Slug</TableHead>
          <TableHead className="px-4 text-muted-foreground">Membros</TableHead>
          <TableHead className="px-4 text-muted-foreground">
            Criado em
          </TableHead>
          <TableHead className="w-12 px-4">
            <span className="sr-only">Ações</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {organizations.map((organization) => {
          const createdAt =
            organization.createdAt instanceof Date
              ? organization.createdAt
              : new Date(organization.createdAt)

          return (
            <TableRow key={organization.id} className="group/row">
              <TableCell className="px-4 py-3">
                <div className="flex min-w-0 items-center gap-2">
                  <OrgAvatar
                    org={{
                      id: organization.id,
                      name: organization.name,
                      slug: organization.slug,
                      logo: organization.logo,
                    }}
                    className="size-8 after:rounded-full"
                  />
                  <span className="truncate text-sm font-medium">
                    {organization.name}
                  </span>
                </div>
              </TableCell>
              <TableCell className="px-4 py-3">
                <span className="block max-w-40 truncate text-sm text-muted-foreground">
                  {organization.slug}
                </span>
              </TableCell>
              <TableCell className="px-4 py-3">
                <span className="text-sm tabular-nums">
                  {organization.memberCount}
                </span>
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
                <AdminOrganizationRowActions
                  organization={organization}
                  onDelete={onDelete}
                  isDeleting={deletingOrganizationId === organization.id}
                />
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
