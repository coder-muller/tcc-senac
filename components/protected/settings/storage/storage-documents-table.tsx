"use client"

import * as React from "react"
import type { RowSelectionState } from "@tanstack/react-table"

import { ListTable } from "@/components/protected/list/list-table"
import type { RowMotion } from "@/components/protected/list/use-row-motion"
import type { OrganizationStorageDocument } from "@/server/documents/document-schema"

import {
  buildStorageColumns,
  StorageSkeletonRows,
  storageColumnClassName,
} from "./storage-columns"

export type StorageDocumentsTableProps = {
  documents: OrganizationStorageDocument[] | undefined
  isLoading: boolean
  isFetching: boolean
  canUpdate: boolean
  canDelete: boolean
  deletingDocumentId: string | null
  rowSelection: RowSelectionState
  onRowSelectionChange: React.Dispatch<React.SetStateAction<RowSelectionState>>
  onOpen: (document: OrganizationStorageDocument) => Promise<void>
  onDownload: (document: OrganizationStorageDocument) => Promise<void>
  onRename: (
    document: OrganizationStorageDocument,
    label: string
  ) => Promise<void>
  onDelete: (documentId: string) => Promise<void>
  emptyState: React.ReactNode
  motion: { motionOf: (id: string) => RowMotion | undefined }
  footer?: React.ReactNode
}

export function StorageDocumentsTable({
  documents,
  isLoading,
  isFetching,
  canUpdate,
  canDelete,
  deletingDocumentId,
  rowSelection,
  onRowSelectionChange,
  onOpen,
  onDownload,
  onRename,
  onDelete,
  emptyState,
  motion,
  footer,
}: StorageDocumentsTableProps) {
  const [editingId, setEditingId] = React.useState<string | null>(null)

  const columns = React.useMemo(
    () =>
      buildStorageColumns({
        canUpdate,
        canDelete,
        editingId,
        deletingDocumentId,
        onOpen,
        onDownload,
        onStartEdit: (document) => {
          if (!canUpdate) return
          setEditingId(document.id)
        },
        onCancelEdit: () => setEditingId(null),
        onRename: async (document, label) => {
          await onRename(document, label)
          setEditingId(null)
        },
        onDelete,
      }),
    [
      canDelete,
      canUpdate,
      deletingDocumentId,
      editingId,
      onDelete,
      onDownload,
      onOpen,
      onRename,
    ]
  )

  // The select column stays put for everyone, disabled where selecting is
  // off limits; only the actions column leaves when nobody can act on it.
  const showActions = canUpdate || canDelete

  return (
    <ListTable
      columns={columns}
      data={documents}
      getRowId={(document) => document.id}
      isLoading={isLoading}
      isFetching={isFetching}
      rowSelection={rowSelection}
      onRowSelectionChange={onRowSelectionChange}
      enableRowSelection={canDelete}
      columnClassName={storageColumnClassName}
      hiddenColumnIds={showActions ? [] : ["actions"]}
      skeletonRows={<StorageSkeletonRows showActions={showActions} />}
      emptyState={emptyState}
      rowMotion={motion}
      footer={footer}
      onRowClick={(document) => {
        if (editingId === document.id) return
        void onOpen(document)
      }}
      rowClassName={(document) =>
        deletingDocumentId === document.id ? "opacity-60" : undefined
      }
    />
  )
}
