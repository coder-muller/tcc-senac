"use client"

import { useRouter } from "next/navigation"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { useCreateOrganization } from "@/hooks/use-organizations"
import {
  createOrganizationSchema,
  type CreateOrganizationInput,
} from "@/server/organizations/organization-schema"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

type CreateOrganizationFormProps = {
  onSuccess?: () => void
  autoFocus?: boolean
}

export function CreateOrganizationForm({
  onSuccess,
  autoFocus,
}: CreateOrganizationFormProps) {
  const router = useRouter()
  const createOrganization = useCreateOrganization()

  const form = useForm<CreateOrganizationInput>({
    resolver: zodResolver(createOrganizationSchema),
    defaultValues: { name: "" },
  })

  const isSubmitting =
    form.formState.isSubmitting || createOrganization.isPending

  function onSubmit(data: CreateOrganizationInput) {
    createOrganization.mutate(data, {
      onSuccess: (organization) => {
        toast.success(`${organization.name} criada com sucesso`)
        onSuccess?.()
        router.refresh()
      },
      onError: (error) => toast.error(error.message),
    })
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        <Controller
          control={form.control}
          name="name"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Nome da organização</FieldLabel>
              <FieldContent>
                <Input
                  id={field.name}
                  aria-invalid={fieldState.invalid}
                  placeholder="Ex: Studio Moment"
                  autoFocus={autoFocus}
                  autoComplete="organization"
                  disabled={isSubmitting}
                  {...field}
                />
              </FieldContent>
              {fieldState.error ? (
                <FieldError>{fieldState.error.message}</FieldError>
              ) : (
                <FieldDescription>
                  Você poderá convidar sua equipe depois.
                </FieldDescription>
              )}
            </Field>
          )}
        />

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Spinner className="size-4" aria-hidden />
              Criando...
            </>
          ) : (
            "Criar organização"
          )}
        </Button>
      </FieldGroup>
    </form>
  )
}
