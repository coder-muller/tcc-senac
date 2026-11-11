"use client"

import type { CSSProperties } from "react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import type { RowSelectionState } from "@tanstack/react-table"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useCategories } from "@/hooks/use-categories"
import { useHotkey } from "@/hooks/use-hotkey"
import { useRowHighlight } from "@/components/protected/list/use-row-highlight"
import { useRowMotion } from "@/components/protected/list/use-row-motion"
import {
  categoryFormSchema,
  type CategoryFormInput,
  type CategoryListItem,
} from "@/server/categories/category-schema"
import { DeleteItemsDialog } from "@/components/protected/list/delete-items-dialog"
import { ListCard } from "@/components/protected/list/list-card"
import { ListLoadMore } from "@/components/protected/list/list-load-more"
import { ListToolbar } from "@/components/protected/list/list-toolbar"
import { SettingsPageHeader } from "@/components/protected/settings/settings-page-header"
import { OrganizationPill } from "@/components/protected/settings/shared/organization-pill"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { Skeleton } from "@/components/ui/skeleton"

import { CategoriesDialog } from "./categories-dialog"
import { CategoriesTable } from "./categories-table"
import { CategoriesErrorState } from "./error-state"
import { HugeiconsIcon } from "@hugeicons/react"
import { Add01Icon, SearchIcon, Tag01Icon } from "@hugeicons/core-free-icons"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getCategoryId(category: CategoryListItem) {
  return category.id
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

const emptyFormValues: CategoryFormInput = {
  name: "",
}

export function CategoriesSettings() {
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(
    null
  )
  const [settingDefaultCategoryId, setSettingDefaultCategoryId] = useState<
    string | null
  >(null)
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryListItem | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [deleteTarget, setDeleteTarget] = useState<CategoryListItem[]>([])
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  const {
    categories,
    categoriesQuery,
    isLoadingCategories,
    isFetchingCategories,
    errorCategories,
    refetchCategories,
    permissions,
    isLoadingPermissions,
    createCategoryMutation,
    updateCategoryMutation,
    deleteCategoryMutation,
    deleteCategoriesMutation,
    setDefaultCategoryMutation,
    handleSearchChange,
    search,
    searchInput,
  } = useCategories()

  const form = useForm<CategoryFormInput>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: emptyFormValues,
  })

  // The selection survives scrolling, so it only resets when the search
  // moves.
  const listKey = JSON.stringify([search])
  const [previousListKey, setPreviousListKey] = useState(listKey)

  if (listKey !== previousListKey) {
    setPreviousListKey(listKey)
    setRowSelection({})
  }

  const motion = useRowMotion(categories, getCategoryId, listKey)
  const { highlight, onOpenChangeComplete, rowClassName } = useRowHighlight(
    categories,
    getCategoryId,
    listKey,
    isDialogOpen,
    motion.enter
  )

  const selectedCategories = useMemo(
    () => categories?.filter((category) => rowSelection[category.id]) ?? [],
    [categories, rowSelection]
  )

  const canCreate = permissions?.canCreate ?? false
  const canUpdate = permissions?.canUpdate ?? false
  const canDelete = permissions?.canDelete ?? false

  const handleOpenCreateDialog = useCallback(() => {
    setSelectedCategory(null)
    form.reset(emptyFormValues)
    setIsDialogOpen(true)
  }, [form])

  useHotkey({
    key: "n",
    handler: handleOpenCreateDialog,
    enabled: canCreate && !isDialogOpen,
  })

  useEffect(() => {
    if (!errorCategories || !categories) return

    toast.error("Não foi possível atualizar a lista", {
      id: "categories-refetch-error",
      description: getErrorMessage(errorCategories, ""),
      action: {
        label: "Tentar de novo",
        onClick: () => void refetchCategories(),
      },
    })
  }, [categories, errorCategories, refetchCategories])

  function handleOpenEditDialog(category: CategoryListItem) {
    setSelectedCategory(category)
    form.reset({
      name: category.name,
    })
    setIsDialogOpen(true)
  }

  function resetDialog() {
    setSelectedCategory(null)
    setIsDialogOpen(false)
    form.reset(emptyFormValues)
  }

  async function handleSubmitCategory(data: CategoryFormInput) {
    try {
      if (selectedCategory) {
        await updateCategoryMutation.mutateAsync({
          id: selectedCategory.id,
          ...data,
        })
        toast.success("Categoria atualizada")
      } else {
        const created = await createCategoryMutation.mutateAsync(data)
        highlight(created.id)
        toast.success("Categoria criada")
      }
      resetDialog()
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          selectedCategory
            ? "Não foi possível atualizar a categoria"
            : "Não foi possível criar a categoria"
        )
      )
    }
  }

  async function handleDeleteCategory(categoryId: string) {
    setDeletingCategoryId(categoryId)

    try {
      await deleteCategoryMutation.mutateAsync(categoryId)
      motion.exit([categoryId])
      toast.success("Categoria excluída")
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Não foi possível excluir a categoria")
      )
      throw error
    } finally {
      setDeletingCategoryId(null)
    }
  }

  function handleRequestDelete(targets: CategoryListItem[]) {
    if (targets.length === 0) return

    setDeleteTarget(targets)
    setIsDeleteOpen(true)
  }

  function handleConfirmDelete() {
    const count = deleteTarget.length

    if (count === 0) return

    const ids = deleteTarget.map((category) => category.id)

    deleteCategoriesMutation.mutate(ids, {
      onSuccess: () => {
        motion.exit(ids)
        setIsDeleteOpen(false)
        setRowSelection({})
        toast.success(
          count === 1
            ? "Categoria excluída"
            : `${count} categorias foram excluídas`
        )
      },
      onError: (error) => {
        // Part of the batch may be gone already; the list refetches, so a
        // fresh selection beats retrying ids that no longer exist.
        setIsDeleteOpen(false)
        setRowSelection({})
        toast.error(
          getErrorMessage(error, "Não foi possível excluir as categorias")
        )
      },
    })
  }

  async function handleSetDefaultCategory(categoryId: string) {
    setSettingDefaultCategoryId(categoryId)

    try {
      await setDefaultCategoryMutation.mutateAsync(categoryId)
      toast.success("Categoria marcada como padrão")
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Não foi possível marcar a categoria como padrão"
        )
      )
    } finally {
      setSettingDefaultCategoryId(null)
    }
  }

  const isSubmitting =
    form.formState.isSubmitting ||
    createCategoryMutation.isPending ||
    updateCategoryMutation.isPending

  const isSearching = search !== ""

  const emptyState = (
    <Empty className="border-0 py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {isSearching ? (
            <HugeiconsIcon icon={SearchIcon} strokeWidth={2} />
          ) : (
            <HugeiconsIcon icon={Tag01Icon} strokeWidth={2} />
          )}
        </EmptyMedia>
        <EmptyTitle className="text-base">
          {isSearching
            ? "Nenhuma categoria encontrada"
            : "Nenhuma categoria cadastrada"}
        </EmptyTitle>
        <EmptyDescription>
          {isSearching
            ? "Nenhuma categoria corresponde à busca."
            : "Crie categorias para organizar receitas e despesas."}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        {isSearching ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSearchChange("")}
          >
            Limpar busca
          </Button>
        ) : canCreate ? (
          <Button variant="outline" size="sm" onClick={handleOpenCreateDialog}>
            <HugeiconsIcon
              icon={Add01Icon}
              strokeWidth={2}
              data-icon="inline-start"
            />
            Nova categoria
          </Button>
        ) : null}
      </EmptyContent>
    </Empty>
  )

  return (
    <>
      <div className="flex w-full flex-col gap-6">
        <SettingsPageHeader
          title="Categorias"
          description="Agrupe receitas e despesas das finanças."
          context={<OrganizationPill />}
          actions={
            isLoadingPermissions ? (
              <Skeleton className="h-9 w-40" />
            ) : canCreate ? (
              <Button onClick={handleOpenCreateDialog} aria-keyshortcuts="n">
                <HugeiconsIcon
                  icon={Add01Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
                Nova categoria
                <ShortcutKbd keys={["n"]} data-icon="inline-end" />
              </Button>
            ) : null
          }
        />

        <p role="status" className="sr-only">
          {isFetchingCategories && categories ? "Atualizando categorias…" : ""}
        </p>

        <div className="flex flex-col gap-4">
          <div className="list-enter" style={enterStyle(2)}>
            <ListToolbar
              search={searchInput}
              onSearchChange={handleSearchChange}
              placeholder="Buscar categorias"
              searchLabel="Buscar categorias por nome"
              selectedCount={selectedCategories.length}
              selectionLabel="Ações para as categorias selecionadas"
              onDeleteSelected={() => handleRequestDelete(selectedCategories)}
              onClearSelection={() => setRowSelection({})}
              hotkeysEnabled={!isDialogOpen && !isDeleteOpen}
            />
          </div>

          <div className="list-enter" style={enterStyle(3)}>
            {errorCategories && !categories ? (
              <CategoriesErrorState onRetry={() => void refetchCategories()} />
            ) : (
              <ListCard>
                <CategoriesTable
                  categories={motion.rows}
                  motion={motion}
                  rowClassName={rowClassName}
                  footer={<ListLoadMore query={categoriesQuery} />}
                  isLoading={isLoadingPermissions || isLoadingCategories}
                  isFetching={isFetchingCategories}
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                  deletingCategoryId={deletingCategoryId}
                  settingDefaultCategoryId={settingDefaultCategoryId}
                  onEdit={handleOpenEditDialog}
                  onSetDefault={handleSetDefaultCategory}
                  onDelete={handleDeleteCategory}
                  rowSelection={rowSelection}
                  onRowSelectionChange={setRowSelection}
                  emptyState={emptyState}
                />
              </ListCard>
            )}
          </div>
        </div>
      </div>

      <DeleteItemsDialog
        items={deleteTarget.map((category) => ({
          id: category.id,
          title: category.name,
          subtitle: category.isDefault ? "Padrão" : undefined,
        }))}
        noun={["categoria", "categorias"]}
        description="As categorias são removidas de forma permanente. Se a padrão estiver entre elas, outra assume o lugar."
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={handleConfirmDelete}
        isPending={deleteCategoriesMutation.isPending}
      />

      <CategoriesDialog
        isOpen={isDialogOpen}
        onClose={resetDialog}
        onSubmit={handleSubmitCategory}
        isSubmitting={isSubmitting}
        selectedCategory={selectedCategory}
        form={form}
        onOpenChangeComplete={onOpenChangeComplete}
      />
    </>
  )
}
