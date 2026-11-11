"use client"

import { useCallback, useId } from "react"
import { Controller, type UseFormReturn } from "react-hook-form"

import { useIsMobile } from "@/hooks/use-mobile"
import { useHotkey } from "@/hooks/use-hotkey"
import {
  anamnesisQuestionTypeHints,
  anamnesisQuestionTypeLabels,
  anamnesisQuestionTypes,
  type AnamnesisQuestionFormInput,
  type AnamnesisQuestionType,
} from "@/server/anamnesis/anamnesis-schema"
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
import { ResponsiveSelect } from "@/components/ui/responsive-select"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { Spinner } from "@/components/ui/spinner"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon } from "@hugeicons/core-free-icons"

const typeItems = anamnesisQuestionTypes.map((type) => ({
  value: type,
  label: anamnesisQuestionTypeLabels[type],
}))

type AnamnesisQuestionDialogProps = {
  isOpen: boolean
  isEditing: boolean
  sectionTitle: string
  isSubmitting: boolean
  form: UseFormReturn<AnamnesisQuestionFormInput>
  onClose: () => void
  onSubmit: (data: AnamnesisQuestionFormInput) => void
}

export function AnamnesisQuestionDialog({
  isOpen,
  isEditing,
  sectionTitle,
  isSubmitting,
  form,
  onClose,
  onSubmit,
}: AnamnesisQuestionDialogProps) {
  const isMobile = useIsMobile()
  const formId = useId()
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
    <ResponsiveDialog
      open={isOpen}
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
          title: isEditing ? "Editar pergunta" : "Nova pergunta",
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
            {isEditing ? "Editar pergunta" : "Nova pergunta"}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {isEditing
              ? "Alterar o texto não afeta as respostas já preenchidas."
              : `A pergunta entra no fim da seção ${sectionTitle}.`}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form id={formId} onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              control={form.control}
              name="label"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Pergunta</FieldLabel>
                  <FieldContent>
                    <Input
                      {...field}
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                      placeholder="Está em tratamento médico?"
                      disabled={isSubmitting}
                      autoFocus={!isMobile}
                      maxLength={200}
                    />
                  </FieldContent>
                  {fieldState.error ? (
                    <FieldError>{fieldState.error.message}</FieldError>
                  ) : null}
                </Field>
              )}
            />

            <Controller
              control={form.control}
              name="type"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Tipo de resposta</FieldLabel>
                  <FieldContent>
                    <ResponsiveSelect
                      id={field.name}
                      title="Tipo de resposta"
                      items={typeItems}
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                      className="w-full"
                    />
                    <p className="text-sm text-muted-foreground">
                      {
                        anamnesisQuestionTypeHints[
                          field.value as AnamnesisQuestionType
                        ]
                      }
                    </p>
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
