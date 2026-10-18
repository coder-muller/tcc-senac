"use client"

import { useCallback } from "react"
import { Controller, type UseFormReturn } from "react-hook-form"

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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
      <ResponsiveDialogContent className="sm:max-w-md">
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
        <form onSubmit={form.handleSubmit(onSubmit)}>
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
                      autoFocus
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
                    <Select
                      items={typeItems}
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger id={field.name} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>
                        <SelectGroup>
                          {typeItems.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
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
