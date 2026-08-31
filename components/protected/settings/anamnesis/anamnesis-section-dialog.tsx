"use client"

import { useCallback } from "react"
import { CheckIcon } from "lucide-react"
import { Controller, type UseFormReturn } from "react-hook-form"

import { useHotkey } from "@/hooks/use-hotkey"
import type { AnamnesisSectionFormInput } from "@/server/anamnesis/anamnesis-schema"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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

type AnamnesisSectionDialogProps = {
  isOpen: boolean
  isEditing: boolean
  isSubmitting: boolean
  form: UseFormReturn<AnamnesisSectionFormInput>
  onClose: () => void
  onSubmit: (data: AnamnesisSectionFormInput) => void
}

export function AnamnesisSectionDialog({
  isOpen,
  isEditing,
  isSubmitting,
  form,
  onClose,
  onSubmit,
}: AnamnesisSectionDialogProps) {
  const handleSave = useCallback(() => {
    if (isSubmitting) return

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
    <Dialog
      open={isOpen}
      onOpenChange={(open, eventDetails) => {
        if (!open && isSubmitting) {
          eventDetails.cancel()
          return
        }

        if (!open) onClose()
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar seção" : "Nova seção"}</DialogTitle>
          <DialogDescription>
            Seções agrupam as perguntas na ficha e na impressão.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              control={form.control}
              name="title"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Título</FieldLabel>
                  <FieldContent>
                    <Input
                      {...field}
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                      placeholder="Histórico médico"
                      disabled={isSubmitting}
                      autoFocus
                      maxLength={80}
                    />
                  </FieldContent>
                  {fieldState.error ? (
                    <FieldError>{fieldState.error.message}</FieldError>
                  ) : null}
                </Field>
              )}
            />

            <DialogFooter>
              <Button
                type="submit"
                disabled={isSubmitting}
                aria-keyshortcuts="Meta+Enter Control+Enter"
              >
                {isSubmitting ? (
                  <Spinner />
                ) : (
                  <CheckIcon data-icon="inline-start" />
                )}
                {isSubmitting ? "Salvando..." : "Salvar"}
                {isSubmitting ? null : (
                  <ShortcutKbd keys={["mod", "enter"]} data-icon="inline-end" />
                )}
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}
