"use client"

import { useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import { MAX_LABEL_LENGTH } from "@/lib/storage/upload-policy"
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
import { Spinner } from "@/components/ui/spinner"

const renameSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Informe um nome para o arquivo")
    .max(
      MAX_LABEL_LENGTH,
      `O nome deve ter no máximo ${MAX_LABEL_LENGTH} caracteres`
    ),
})

type RenameFormInput = z.input<typeof renameSchema>

type CustomerRenameDocumentDialogProps = {
  isOpen: boolean
  label: string
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (label: string) => Promise<void>
}

export function CustomerRenameDocumentDialog({
  isOpen,
  label,
  isSubmitting,
  onClose,
  onSubmit,
}: CustomerRenameDocumentDialogProps) {
  const form = useForm<RenameFormInput>({
    resolver: zodResolver(renameSchema),
    defaultValues: { label },
  })

  useEffect(() => {
    if (!isOpen) return
    form.reset({ label })
  }, [form, isOpen, label])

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
          <DialogTitle>Renomear documento</DialogTitle>
          <DialogDescription>
            Esse nome aparece na lista e ajuda a encontrar o arquivo depois.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={form.handleSubmit(async (data) => {
            await onSubmit(data.label.trim())
          })}
        >
          <FieldGroup>
            <Controller
              control={form.control}
              name="label"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Nome</FieldLabel>
                  <FieldContent>
                    <Input
                      {...field}
                      id={field.name}
                      autoComplete="off"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid ? (
                      <FieldError>{fieldState.error?.message}</FieldError>
                    ) : null}
                  </FieldContent>
                </Field>
              )}
            />
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Spinner data-icon="inline-start" /> : null}
              {isSubmitting ? "Salvando..." : "Salvar nome"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
