"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

import { useCategories } from "@/hooks/use-categories"
import { cn } from "@/lib/utils"
import { categoryFormSchema } from "@/server/categories/category-schema"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command"
import {
  ResponsivePopover,
  ResponsivePopoverContent,
  ResponsivePopoverTrigger,
} from "@/components/ui/responsive-popover"
import { Spinner } from "@/components/ui/spinner"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  UnfoldMoreIcon,
  Add01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons"

const SEARCH_DEBOUNCE_MS = 300
const COMBOBOX_LIMIT = 20
const CREATE_CATEGORY_VALUE = "create-category"

export type CategoryOption = {
  id: string
  name: string
}

type CategoryComboboxProps = {
  value: CategoryOption | null
  onChange: (category: CategoryOption | null) => void
  disabled?: boolean
  id?: string
  name?: string
  placeholder?: string
  "aria-invalid"?: boolean
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function normalizeName(value: string) {
  return value
    .trim()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("pt-BR")
}

function hasExactNameMatch(items: { name: string }[], query: string) {
  const normalized = normalizeName(query)

  return items.some((item) => normalizeName(item.name) === normalized)
}

function CreateCategoryItem({
  name,
  isCreating,
  onSelect,
}: {
  name: string
  isCreating: boolean
  onSelect: () => void
}) {
  return (
    <div className="sticky bottom-0 z-10 border-t bg-muted p-1">
      <CommandItem
        value={CREATE_CATEGORY_VALUE}
        disabled={isCreating}
        className="rounded-md py-2 data-selected:bg-background"
        onSelect={onSelect}
      >
        <span
          aria-hidden
          className="flex size-5 shrink-0 items-center justify-center rounded-full border border-dashed border-muted-foreground/50"
        >
          {isCreating ? (
            <Spinner className="size-3" />
          ) : (
            <HugeiconsIcon
              icon={Add01Icon}
              strokeWidth={2}
              className="size-3 text-muted-foreground"
            />
          )}
        </span>
        <span className="min-w-0 truncate">
          Criar <span className="font-medium text-foreground">«{name}»</span>
        </span>
        <CommandShortcut className="hidden" />
      </CommandItem>
    </div>
  )
}

export function CategoryCombobox({
  value,
  onChange,
  disabled,
  id,
  name,
  placeholder = "Selecionar categoria",
  "aria-invalid": ariaInvalid,
}: CategoryComboboxProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [search, setSearch] = useState("")

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setSearch(query.trim())
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
  }, [query])

  const {
    categories,
    isLoadingCategories,
    isPlaceholderCategories,
    isFetchingCategories,
    errorCategories,
    permissions,
    createCategoryMutation,
  } = useCategories({
    search,
    limit: COMBOBOX_LIMIT,
  })

  const items = categories ?? []
  // Held rows from the previous search, or a search still being debounced,
  // say nothing about whether this name exists.
  const isPending =
    isLoadingCategories ||
    isPlaceholderCategories ||
    query.trim() !== search ||
    (isFetchingCategories && items.length === 0)
  const isCreating = createCategoryMutation.isPending
  const trimmedQuery = query.trim()
  const canCreate = permissions?.canCreate ?? false
  const canShowCreate =
    canCreate &&
    !disabled &&
    !errorCategories &&
    !isPending &&
    categoryFormSchema.shape.name.safeParse(trimmedQuery).success &&
    !hasExactNameMatch(items, trimmedQuery)

  function handleOpenChange(next: boolean) {
    if (!next && isCreating) {
      return
    }

    setOpen(next)
    if (!next) {
      setQuery("")
      setSearch("")
    }
  }

  function handleClear() {
    onChange(null)
  }

  async function handleCreate() {
    if (!canShowCreate || isCreating) {
      return
    }

    try {
      const category = await createCategoryMutation.mutateAsync({
        name: trimmedQuery,
      })

      onChange({ id: category.id, name: category.name })
      setOpen(false)
      setQuery("")
      setSearch("")
      toast.success("Categoria criada")
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível criar a categoria"))
    }
  }

  return (
    <div className="flex w-full items-center gap-1">
      <ResponsivePopover open={open} onOpenChange={handleOpenChange}>
        <ResponsivePopoverTrigger
          disabled={disabled}
          render={
            <Button
              id={id}
              name={name}
              type="button"
              variant="outline"
              aria-expanded={open}
              aria-invalid={ariaInvalid}
              className="w-full min-w-0 flex-1 justify-between font-normal"
            />
          }
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value?.name ?? placeholder}
          </span>
          <HugeiconsIcon
            icon={UnfoldMoreIcon}
            strokeWidth={2}
            data-icon="inline-end"
            className="opacity-50"
          />
        </ResponsivePopoverTrigger>
        <ResponsivePopoverContent
          title="Categoria"
          sheetClassName="h-[calc(100dvh-6rem)]"
          align="start"
          className="w-[var(--anchor-width)] gap-0 p-0"
        >
          <Command shouldFilter={false} className="p-0">
            <CommandInput
              placeholder="Buscar categoria..."
              value={query}
              disabled={isCreating}
              onValueChange={setQuery}
            />
            <CommandList className={canShowCreate ? "scroll-pb-14" : undefined}>
              {errorCategories ? (
                <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                  Não foi possível carregar as categorias.
                </p>
              ) : isPending ? (
                <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                  Carregando...
                </p>
              ) : (
                <>
                  {items.length === 0 && !canShowCreate ? (
                    <CommandEmpty>Nenhuma categoria encontrada.</CommandEmpty>
                  ) : null}
                  {items.length > 0 ? (
                    <CommandGroup>
                      {items.map((category) => (
                        <CommandItem
                          key={category.id}
                          value={category.id}
                          data-checked={category.id === value?.id}
                          disabled={isCreating}
                          onSelect={() => {
                            onChange(
                              category.id === value?.id
                                ? null
                                : { id: category.id, name: category.name }
                            )
                            setOpen(false)
                          }}
                        >
                          {category.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  ) : null}
                  {canShowCreate ? (
                    <CreateCategoryItem
                      name={trimmedQuery}
                      isCreating={isCreating}
                      onSelect={() => {
                        void handleCreate()
                      }}
                    />
                  ) : null}
                </>
              )}
            </CommandList>
          </Command>
        </ResponsivePopoverContent>
      </ResponsivePopover>
      {value ? (
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={disabled || isCreating}
          aria-label="Limpar categoria"
          onClick={handleClear}
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
        </Button>
      ) : null}
    </div>
  )
}
