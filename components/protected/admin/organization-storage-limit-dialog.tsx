"use client"

import { useId, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { useIsMobile } from "@/hooks/use-mobile"
import { useUpdateAdminStorageLimit } from "@/hooks/use-admin-organizations"
import { formatFileSize } from "@/lib/formatters"
import {
  BYTES_PER_GB,
  MAX_STORAGE_LIMIT_BYTES,
  MIN_STORAGE_LIMIT_BYTES,
} from "@/lib/storage/storage-limit"
import type { AdminOrganizationListItem } from "@/server/admin/admin-schema"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { Spinner } from "@/components/ui/spinner"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon } from "@hugeicons/core-free-icons"

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function toGigabytes(bytes: number) {
  return String(Math.round((bytes / BYTES_PER_GB) * 100) / 100).replace(
    ".",
    ","
  )
}

type OrganizationStorageLimitDialogProps = {
  organization: AdminOrganizationListItem
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function OrganizationStorageLimitDialog({
  organization,
  open,
  onOpenChange,
}: OrganizationStorageLimitDialogProps) {
  const isMobile = useIsMobile()
  const formId = useId()
  const mutation = useUpdateAdminStorageLimit()
  const [value, setValue] = useState(() =>
    toGigabytes(organization.storageLimitBytes)
  )
  const [error, setError] = useState<string | null>(null)
  const [wasOpen, setWasOpen] = useState(open)

  // Each opening starts from the saved limit, not what was last typed.
  if (open !== wasOpen) {
    setWasOpen(open)

    if (open) {
      setValue(toGigabytes(organization.storageLimitBytes))
      setError(null)
    }
  }

  function handleOpenChange(next: boolean) {
    if (!next && mutation.isPending) return

    onOpenChange(next)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const limitBytes = Math.round(
      Number(value.replace(",", ".")) * BYTES_PER_GB
    )

    if (
      !Number.isFinite(limitBytes) ||
      limitBytes < MIN_STORAGE_LIMIT_BYTES ||
      limitBytes > MAX_STORAGE_LIMIT_BYTES
    ) {
      setError("Informe um limite entre 0,1 e 1024 GB")
      return
    }

    mutation.mutate(
      { organizationId: organization.id, limitBytes },
      {
        onSuccess: () => {
          toast.success(`Limite de ${organization.name} atualizado`)
          onOpenChange(false)
        },
        onError: (mutationError) => {
          setError(
            getErrorMessage(
              mutationError,
              "Não foi possível atualizar o limite de armazenamento"
            )
          )
        },
      }
    )
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogContent
        className="sm:max-w-md"
        bar={{
          title: "Limite de armazenamento",
          submit: {
            label: "Salvar",
            form: formId,
            pending: mutation.isPending,
            disabled: mutation.isPending,
          },
          pending: mutation.isPending,
        }}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Limite de armazenamento</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {organization.name} usa {formatFileSize(organization.usedBytes)}.
            Acima do limite, novos envios são recusados.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form
          id={formId}
          onSubmit={handleSubmit}
          className="flex flex-col gap-6"
        >
          <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor="storage-limit">Limite</FieldLabel>
            <FieldContent>
              <InputGroup>
                <InputGroupInput
                  id="storage-limit"
                  inputMode="decimal"
                  value={value}
                  onChange={(event) => {
                    setValue(event.target.value)
                    setError(null)
                  }}
                  aria-invalid={error ? true : undefined}
                  disabled={mutation.isPending}
                  autoFocus={!isMobile}
                  className="tabular-nums"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>GB</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
            </FieldContent>
            {error ? (
              <FieldError>{error}</FieldError>
            ) : (
              <FieldDescription>Entre 0,1 e 1024 GB.</FieldDescription>
            )}
          </Field>

          <ResponsiveDialogFooter>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Spinner />
              ) : (
                <HugeiconsIcon
                  icon={Tick02Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
              )}
              {mutation.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
