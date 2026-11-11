"use client"

import { useCallback, useId, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { HugeiconsIcon } from "@hugeicons/react"
import { UserAdd01Icon } from "@hugeicons/core-free-icons"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { useIsMobile } from "@/hooks/use-mobile"
import { useHotkey } from "@/hooks/use-hotkey"
import {
  inviteMemberSchema,
  type InviteMemberInput,
} from "@/server/organizations/organization-schema"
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

import { assignableRoles } from "./utils"

const emptyInviteValues: InviteMemberInput = { email: "", role: "member" }

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

type InviteMemberDialogProps = {
  onInvite: (input: InviteMemberInput) => Promise<void>
  isPending: boolean
  hotkeysEnabled?: boolean
  onOpenChange?: (open: boolean) => void
  onOpenChangeComplete?: (open: boolean) => void
}

export function InviteMemberDialog({
  onInvite,
  isPending,
  hotkeysEnabled = true,
  onOpenChange,
  onOpenChangeComplete,
}: InviteMemberDialogProps) {
  const isMobile = useIsMobile()
  const formId = useId()
  const [isOpen, setIsOpenState] = useState(false)

  const setIsOpen = useCallback(
    (open: boolean) => {
      setIsOpenState(open)
      onOpenChange?.(open)
    },
    [onOpenChange]
  )
  const form = useForm<InviteMemberInput>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: emptyInviteValues,
  })

  const isSubmitting = form.formState.isSubmitting || isPending

  const handleOpen = useCallback(() => {
    setIsOpen(true)
  }, [setIsOpen])

  const handleClose = useCallback(() => {
    if (isSubmitting) return
    setIsOpen(false)
    form.reset(emptyInviteValues)
  }, [form, isSubmitting, setIsOpen])

  const onSubmit = useCallback(
    async (data: InviteMemberInput) => {
      try {
        await onInvite(data)
        toast.success(`Convite criado para ${data.email}`)
        form.reset(emptyInviteValues)
        setIsOpen(false)
      } catch (error) {
        toast.error(getErrorMessage(error, "Não foi possível criar o convite"))
      }
    },
    [form, onInvite, setIsOpen]
  )

  const handleSave = useCallback(() => {
    if (isSubmitting) return
    void form.handleSubmit(onSubmit)()
  }, [form, isSubmitting, onSubmit])

  useHotkey({
    key: "n",
    handler: handleOpen,
    enabled: hotkeysEnabled && !isOpen,
  })

  useHotkey({
    key: "Enter",
    mod: true,
    handler: handleSave,
    enabled: isOpen && !isSubmitting,
    ignoreWhenTyping: false,
    ignoreWhenOverlay: false,
  })

  return (
    <>
      <Button
        onClick={handleOpen}
        aria-keyshortcuts="n"
        className="w-full shrink-0 sm:w-auto"
      >
        <HugeiconsIcon
          icon={UserAdd01Icon}
          strokeWidth={2}
          data-icon="inline-start"
        />
        Convidar membro
        <ShortcutKbd keys={["n"]} data-icon="inline-end" />
      </Button>

      <ResponsiveDialog
        open={isOpen}
        onOpenChangeComplete={onOpenChangeComplete}
        onOpenChange={(open, eventDetails) => {
          if (!open && isSubmitting) {
            eventDetails.cancel()
            return
          }

          if (!open) handleClose()
        }}
      >
        <ResponsiveDialogContent
          bar={{
            title: "Convidar membro",
            submit: {
              label: "Convidar",
              form: formId,
              pending: isSubmitting,
              disabled: isSubmitting,
            },
            pending: isSubmitting,
          }}
        >
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>Convidar membro</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              A pessoa vê o convite ao entrar com este e-mail.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <form id={formId} onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
              <Controller
                control={form.control}
                name="email"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>E-mail</FieldLabel>
                    <FieldContent>
                      <Input
                        {...field}
                        id={field.name}
                        type="email"
                        aria-invalid={fieldState.invalid}
                        placeholder="nome@estudio.com"
                        disabled={isSubmitting}
                        autoFocus={!isMobile}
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
                name="role"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Papel</FieldLabel>
                    <FieldContent>
                      <ResponsiveSelect
                        id={field.name}
                        title="Papel"
                        items={assignableRoles}
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={isSubmitting}
                        aria-invalid={fieldState.invalid}
                        className="w-full"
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
                  {isSubmitting ? <Spinner /> : null}
                  {isSubmitting ? "Convidando..." : "Convidar"}
                  {isSubmitting ? null : (
                    <ShortcutKbd
                      keys={["mod", "enter"]}
                      data-icon="inline-end"
                    />
                  )}
                </Button>
              </ResponsiveDialogFooter>
            </FieldGroup>
          </form>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </>
  )
}
