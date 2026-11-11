"use client"

import { useMemo } from "react"

import { ListCard } from "@/components/protected/list/list-card"
import { ListTable } from "@/components/protected/list/list-table"

import {
  buildStorageColumns,
  StorageSkeletonRows,
  storageColumnClassName,
} from "./storage-columns"

const noop = async () => {}

/**
 * The storage table while nothing is known yet (permissions, Suspense): the
 * real header with skeleton rows, so the table does not change shape once the
 * rows land.
 */
export function StorageTableSkeleton() {
  const columns = useMemo(
    () =>
      buildStorageColumns({
        canUpdate: true,
        canDelete: true,
        editingId: null,
        deletingDocumentId: null,
        onOpen: noop,
        onDownload: noop,
        onStartEdit: () => {},
        onCancelEdit: () => {},
        onRename: noop,
        onDelete: noop,
      }),
    []
  )

  return (
    <ListCard>
      <ListTable
        columns={columns}
        data={undefined}
        getRowId={(document) => document.id}
        isLoading
        isFetching={false}
        rowSelection={{}}
        onRowSelectionChange={() => {}}
        enableRowSelection={false}
        columnClassName={storageColumnClassName}
        skeletonRows={<StorageSkeletonRows />}
        emptyState={null}
      />
    </ListCard>
  )
}
