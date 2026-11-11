"use client"

import { useCallback, useId } from "react"
import { Controller, type UseFormReturn } from "react-hook-form"

import { useIsMobile } from "@/hooks/use-mobile"
import { useHotkey } from "@/hooks/use-hotkey"
import type { Category } from "@/lib/db/schema"
import type { CategoryFormInput } from "@/server/categories/category-schema"
import { Button } from "@/components/ui/button"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { Spinner } from "@/components/ui/spinner"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon } from "@hugeicons/core-free-icons"

type CategoriesDialogProps = {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: CategoryFormInput) => void
  isSubmitting: boolean
  selectedCategory: Category | null
  form: UseFormReturn<CategoryFormInput>
  onOpenChangeComplete?: (open: boolean) => void
}

export function CategoriesDialog({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  selectedCategory,
  form,
  onOpenChangeComplete,
}: CategoriesDialogProps) {
  const isMobile = useIsMobile()
  const formId = useId()
  const handleSave = useCallback(() => {
    if (isSubmitting) {
      return
    }

    void form.handleSubmit(onSubmit)()
  }, [form, isSubmitting, onSubmit])

  useHotkey({
    key: "Enter",
    mod: true,
    handler: handleSave,
    enabled: isOpen && !isSubmitting,
    ignoreWhenTyping: false,
    ignoreWhenOverlay: false,
  })

  return (
    <ResponsiveDialog
      open={isOpen}
      onOpenChangeComplete={onOpenChangeComplete}
      onOpenChange={(open, eventDetails) => {
        if (!open && isSubmitting) {
          eventDetails.cancel()
          return
        }

        if (!open) onClose()
      }}
    >
      <ResponsiveDialogContent
        className="sm:max-w-md"
        bar={{
          title: selectedCategory ? "Editar categoria" : "Nova categoria",
          submit: {
            label: "Salvar",
            form: formId,
            pending: isSubmitting,
            disabled: isSubmitting,
          },
          pending: isSubmitting,
        }}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {selectedCategory ? "Editar categoria" : "Nova categoria"}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {selectedCategory
              ? "Atualize o nome desta categoria."
              : "Informe o nome para cadastrar uma categoria."}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form id={formId} onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Nome</FieldLabel>
                  <FieldContent>
                    <Input
                      {...field}
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                      placeholder="Aluguel"
                      disabled={isSubmitting}
                      autoFocus={!isMobile}
                      maxLength={128}
                    />
                  </FieldContent>
                  {fieldState.error ? (
                    <FieldError>{fieldState.error.message}</FieldError>
                  ) : null}
                </Field>
              )}
            />

            <ResponsiveDialogFooter>
              <Button
                type="submit"
                disabled={isSubmitting}
                aria-keyshortcuts="Meta+Enter Control+Enter"
              >
                {isSubmitting ? (
                  <Spinner />
                ) : (
                  <HugeiconsIcon
                    icon={Tick02Icon}
                    strokeWidth={2}
                    data-icon="inline-start"
                  />
                )}
                {isSubmitting ? "Salvando..." : "Salvar"}
                {isSubmitting ? null : (
                  <ShortcutKbd keys={["mod", "enter"]} data-icon="inline-end" />
                )}
              </Button>
            </ResponsiveDialogFooter>
          </FieldGroup>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
