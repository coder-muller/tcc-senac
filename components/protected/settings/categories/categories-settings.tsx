"use client"

import type { CSSProperties } from "react"
import { useCallback, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon, SearchIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useCategories } from "@/hooks/use-categories"
import { useHotkey } from "@/hooks/use-hotkey"
import { cn } from "@/lib/utils"
import {
  categoryFormSchema,
  type CategoryFormInput,
  type CategoryListItem,
} from "@/server/categories/category-schema"
import { CustomersPagination } from "@/components/protected/customers/customers-pagination"
import { SettingsPageHeader } from "@/components/protected/settings/settings-page-header"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"

import { CategoriesDialog } from "./categories-dialog"
import { CategoriesTable } from "./categories-table"
import { CategoriesEmptyState } from "./empty-state"
import { CategoriesErrorState } from "./error-state"
import { CategoriesLoadingState } from "./loading-state"
import { CategoriesNoResultState } from "./no-result-state"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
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
  const searchInputRef = useRef<HTMLInputElement>(null)

  const {
    categories,
    isLoadingCategories,
    isFetchingCategories,
    errorCategories,
    refetchCategories,
    permissions,
    createCategoryMutation,
    updateCategoryMutation,
    deleteCategoryMutation,
    setDefaultCategoryMutation,
    handlePageChange,
    handleSearchChange,
    hasCategories,
    hasNextPage,
    hasPreviousPage,
    page,
    limit,
    search,
    searchInput,
  } = useCategories()

  const form = useForm<CategoryFormInput>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: emptyFormValues,
  })

  const canCreate = permissions?.canCreate ?? false
  const canUpdate = permissions?.canUpdate ?? false
  const canDelete = permissions?.canDelete ?? false

  const handleOpenCreateDialog = useCallback(() => {
    setSelectedCategory(null)
    form.reset(emptyFormValues)
    setIsDialogOpen(true)
  }, [form])

  const handleFocusSearch = useCallback(() => {
    const input = searchInputRef.current

    if (!input) {
      return
    }

    input.focus()
    input.select()
  }, [])

  useHotkey({
    key: "/",
    handler: handleFocusSearch,
    enabled: !isDialogOpen,
  })

  useHotkey({
    key: "n",
    handler: handleOpenCreateDialog,
    enabled: canCreate && !isDialogOpen,
  })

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
        await createCategoryMutation.mutateAsync(data)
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

  const content = (() => {
    if (isLoadingCategories) {
      return <CategoriesLoadingState />
    }

    if (errorCategories) {
      return <CategoriesErrorState onRetry={() => refetchCategories()} />
    }

    if (!hasCategories && search) {
      return (
        <CategoriesNoResultState
          search={search}
          onClearSearch={() => handleSearchChange("")}
        />
      )
    }

    if (!hasCategories) {
      return (
        <CategoriesEmptyState
          onCreate={handleOpenCreateDialog}
          canCreate={canCreate}
        />
      )
    }

    return (
      <div
        className={cn(
          "overflow-hidden rounded-lg border",
          isFetchingCategories && "animate-pulse"
        )}
      >
        <CategoriesTable
          categories={categories?.data ?? []}
          canUpdate={canUpdate}
          canDelete={canDelete}
          onEdit={handleOpenEditDialog}
          onSetDefault={handleSetDefaultCategory}
          onDelete={handleDeleteCategory}
          deletingCategoryId={deletingCategoryId}
          settingDefaultCategoryId={settingDefaultCategoryId}
        />

        <CustomersPagination
          page={page}
          limit={limit}
          total={categories?.total || 0}
          onPageChange={handlePageChange}
          hasPreviousPage={hasPreviousPage}
          hasNextPage={hasNextPage}
          itemLabel="categorias"
        />
      </div>
    )
  })()

  return (
    <>
      <div className="flex w-full flex-col gap-4">
        <SettingsPageHeader
          title="Categorias"
          description="Organize as transações da organização."
        />

        <div
          className="flex list-enter items-center justify-between gap-2"
          style={enterStyle(2)}
        >
          <InputGroup className="w-full max-w-sm">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              ref={searchInputRef}
              placeholder="Buscar categoria"
              value={searchInput}
              onChange={(event) => handleSearchChange(event.target.value)}
              aria-label="Buscar categoria"
              aria-keyshortcuts="/"
            />
            <InputGroupAddon align="inline-end" className="hidden md:flex">
              <ShortcutKbd keys={["/"]} grouped={false} />
            </InputGroupAddon>
          </InputGroup>
          {canCreate ? (
            <Button onClick={handleOpenCreateDialog} aria-keyshortcuts="n">
              <PlusIcon data-icon="inline-start" />
              <span className="hidden md:inline">Nova categoria</span>
              <span className="md:hidden">Categoria</span>
              <ShortcutKbd keys={["n"]} data-icon="inline-end" />
            </Button>
          ) : null}
        </div>

        <div className="list-enter" style={enterStyle(3)}>
          {content}
        </div>
      </div>

      <CategoriesDialog
        isOpen={isDialogOpen}
        onClose={resetDialog}
        onSubmit={handleSubmitCategory}
        isSubmitting={isSubmitting}
        selectedCategory={selectedCategory}
        form={form}
      />
    </>
  )
}
