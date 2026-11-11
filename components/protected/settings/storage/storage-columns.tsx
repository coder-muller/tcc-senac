"use client"

import Link from "next/link"
import { createColumnHelper } from "@tanstack/react-table"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { cn } from "@/lib/utils"
import { documentTypeLabel } from "@/lib/customers/documents"
import { formatFileSize } from "@/lib/formatters"
import { DocumentLabel } from "@/components/protected/customers/customer-document-label"
import { CustomerDocumentThumb } from "@/components/protected/customers/customer-document-thumb"
import { CustomerDocumentsRowActions } from "@/components/protected/customers/customer-documents-row-actions"
import { selectColumnDef } from "@/components/protected/list/list-select-column"
import { listTableFeatures } from "@/components/protected/list/list-table-features"
import { SkeletonRowMenu } from "@/components/protected/list/row-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"
import type { OrganizationStorageDocument } from "@/server/documents/document-schema"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  OrganizationStorageDocument
>()

// Shared with the skeleton rows so they swap in place once data lands.
// Size stays on every width: this screen exists to compare file sizes.
export const storageColumnClassName: Record<string, string> = {
  select: "w-10 pr-0 pl-4",
  file: "min-w-56 md:w-[44%]",
  customer: "hidden w-[22%] md:table-cell",
  type: "hidden w-[12%] lg:table-cell",
  size: "w-[14%] whitespace-nowrap",
  date: "hidden w-[14%] sm:table-cell whitespace-nowrap",
  actions: "w-14 pr-3 text-right",
}

export type StorageColumnsProps = {
  canUpdate: boolean
  canDelete: boolean
  editingId: string | null
  deletingDocumentId: string | null
  onOpen: (document: OrganizationStorageDocument) => Promise<void>
  onDownload: (document: OrganizationStorageDocument) => Promise<void>
  onStartEdit: (document: OrganizationStorageDocument) => void
  onCancelEdit: () => void
  onRename: (
    document: OrganizationStorageDocument,
    label: string
  ) => Promise<void>
  onDelete: (documentId: string) => Promise<void>
}

export function buildStorageColumns({
  canUpdate,
  canDelete,
  editingId,
  deletingDocumentId,
  onOpen,
  onDownload,
  onStartEdit,
  onCancelEdit,
  onRename,
  onDelete,
}: StorageColumnsProps) {
  return columnHelper.columns([
    columnHelper.display(
      selectColumnDef<OrganizationStorageDocument>({
        canSelect: canDelete,
        allLabel: "Selecionar todos os arquivos carregados",
        rowLabel: (document) => `Selecionar ${document.label}`,
      })
    ),
    columnHelper.accessor("label", {
      id: "file",
      header: "Arquivo",
      cell: ({ row }) => {
        const document = row.original
        const isEditing = editingId === document.id

        return (
          <div className="flex min-w-0 items-center gap-3">
            <CustomerDocumentThumb
              contentType={document.contentType}
              label={document.label}
              previewUrl={document.previewUrl}
            />
            <div className="flex h-9 min-w-0 flex-col justify-center">
              <DocumentLabel
                key={isEditing ? `edit-${document.id}` : document.id}
                document={document}
                canUpdate={canUpdate}
                isEditing={isEditing}
                onOpen={() => {
                  void onOpen(document)
                }}
                onStartEdit={() => onStartEdit(document)}
                onCancelEdit={onCancelEdit}
                onSave={(label) => onRename(document, label)}
              />
              <span className="block truncate text-xs text-muted-foreground md:hidden">
                {document.customerName}
              </span>
            </div>
          </div>
        )
      },
    }),
    columnHelper.accessor("customerName", {
      id: "customer",
      header: "Cliente",
      cell: ({ row }) => (
        <Link
          href={`/customers/${row.original.customerId}/documents`}
          className="block truncate text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {row.original.customerName}
        </Link>
      ),
    }),
    columnHelper.accessor("contentType", {
      id: "type",
      header: "Tipo",
      cell: ({ getValue }) => (
        <span className="text-muted-foreground">
          {documentTypeLabel(getValue())}
        </span>
      ),
    }),
    columnHelper.accessor("sizeBytes", {
      id: "size",
      header: "Tamanho",
      cell: ({ getValue }) => (
        <span className="tabular-nums">{formatFileSize(getValue())}</span>
      ),
    }),
    columnHelper.accessor("createdAt", {
      id: "date",
      header: "Enviado em",
      cell: ({ getValue }) => (
        <span className="text-muted-foreground tabular-nums">
          {format(getValue(), "d MMM yyyy", { locale: ptBR })}
        </span>
      ),
    }),
    columnHelper.display({
      id: "actions",
      cell: ({ row }) => {
        const document = row.original

        if (!canUpdate && !canDelete) {
          return null
        }

        return (
          // Shown by default; hidden until hover only where hovering
          // exists, so touch keeps it.
          <span className="inline-flex opacity-100 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0">
            <CustomerDocumentsRowActions
              document={document}
              canUpdate={canUpdate}
              canDelete={canDelete}
              onOpen={() => onOpen(document)}
              onDownload={() => onDownload(document)}
              onRename={() => onStartEdit(document)}
              onDelete={onDelete}
              isDeleting={deletingDocumentId === document.id}
            />
          </span>
        )
      },
    }),
  ])
}

// Varied bar widths so the placeholder reads as rows of different content.
const SKELETON_WIDTHS = [
  {
    file: "w-40",
    sub: "w-24",
    customer: "w-28",
    type: "w-12",
    size: "w-16",
    date: "w-20",
  },
  {
    file: "w-32",
    sub: "w-20",
    customer: "w-24",
    type: "w-10",
    size: "w-14",
    date: "w-24",
  },
  {
    file: "w-48",
    sub: "w-28",
    customer: "w-32",
    type: "w-12",
    size: "w-12",
    date: "w-20",
  },
  {
    file: "w-36",
    sub: "w-24",
    customer: "w-20",
    type: "w-10",
    size: "w-16",
    date: "w-24",
  },
  {
    file: "w-44",
    sub: "w-20",
    customer: "w-28",
    type: "w-12",
    size: "w-14",
    date: "w-20",
  },
  {
    file: "w-28",
    sub: "w-28",
    customer: "w-24",
    type: "w-10",
    size: "w-12",
    date: "w-24",
  },
] as const

export function StorageSkeletonRows({
  showActions = true,
}: {
  showActions?: boolean
}) {
  return SKELETON_WIDTHS.map((widths, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={cn("py-3", storageColumnClassName.select)}>
        <Skeleton className="size-4 rounded-[4px]" />
      </TableCell>
      <TableCell className={cn("py-3", storageColumnClassName.file)}>
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-lg" />
          <div className="flex h-9 flex-col justify-center gap-1.5">
            <Skeleton className={cn("h-3.5", widths.file)} />
            <Skeleton className={cn("h-3 md:hidden", widths.sub)} />
          </div>
        </div>
      </TableCell>
      <TableCell className={cn("py-3", storageColumnClassName.customer)}>
        <Skeleton className={cn("h-3.5", widths.customer)} />
      </TableCell>
      <TableCell className={cn("py-3", storageColumnClassName.type)}>
        <Skeleton className={cn("h-3.5", widths.type)} />
      </TableCell>
      <TableCell className={cn("py-3", storageColumnClassName.size)}>
        <Skeleton className={cn("h-3.5", widths.size)} />
      </TableCell>
      <TableCell className={cn("py-3", storageColumnClassName.date)}>
        <Skeleton className={cn("h-3.5", widths.date)} />
      </TableCell>
      {showActions ? (
        <TableCell className={cn("py-3", storageColumnClassName.actions)}>
          <SkeletonRowMenu />
        </TableCell>
      ) : null}
    </TableRow>
  ))
}
