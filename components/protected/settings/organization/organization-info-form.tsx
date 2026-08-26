"use client"

import { useEffect } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { CheckIcon, DicesIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { z } from "zod"

import { useUpdateOrganization } from "@/hooks/use-organization-settings"
import { createDefaultOrganizationLogo } from "@/lib/organizations/default-organization-logo"
import {
  updateOrganizationSchema,
  type OrganizationDetails,
} from "@/server/organizations/organization-schema"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"

type OrganizationInfoFormProps = {
  organization: OrganizationDetails
  canUpdate: boolean
}

const formSchema = updateOrganizationSchema.extend({
  slug: z.string(),
})

type FormSchema = z.infer<typeof formSchema>

export function OrganizationInfoForm({
  organization,
  canUpdate,
}: OrganizationInfoFormProps) {
  const router = useRouter()
  const updateOrganization = useUpdateOrganization()

  const form = useForm<FormSchema>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      slug: organization.slug,
      name: organization.name,
      logo: organization.logo ?? "",
    },
  })

  useEffect(() => {
    form.reset({
      slug: organization.slug,
      name: organization.name,
      logo: organization.logo ?? "",
    })
  }, [organization, form])

  function onSubmit(data: FormSchema) {
    updateOrganization.mutate(
      { name: data.name, logo: data.logo },
      {
        onSuccess: (result) => {
          toast.success("Informações da organização atualizadas com sucesso!")
          form.reset({
            slug: result.slug,
            name: result.name,
            logo: result.logo ?? "",
          })
          router.refresh()
        },
        onError: (error) => {
          toast.error("Falha ao atualizar informações da organização", {
            description: error.message,
          })
        },
      }
    )
  }

  const isSubmitting = updateOrganization.isPending
  const isDirty = form.formState.isDirty
  const isDisabled = !canUpdate || isSubmitting

  return (
    <Card>
      <CardHeader>
        <CardTitle>Informações da organização</CardTitle>
        <CardDescription>
          Atualize os dados da organização visíveis para todos os membros.
        </CardDescription>
      </CardHeader>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <CardContent>
          <FieldGroup>
            <Controller
              control={form.control}
              name="slug"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Slug</FieldLabel>
                  <FieldContent>
                    <Input
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                      type="text"
                      disabled={true}
                      {...field}
                    />
                  </FieldContent>
                  {fieldState.error ? (
                    <FieldError>{fieldState.error.message}</FieldError>
                  ) : (
                    <FieldDescription>
                      O identificador da organização não pode ser alterado.
                    </FieldDescription>
                  )}
                </Field>
              )}
            />

            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Nome</FieldLabel>
                  <FieldContent>
                    <Input
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                      type="text"
                      placeholder="Ex: Studio Müller"
                      disabled={isDisabled}
                      {...field}
                    />
                  </FieldContent>
                  {fieldState.error && (
                    <FieldError>{fieldState.error.message}</FieldError>
                  )}
                </Field>
              )}
            />

            <Controller
              control={form.control}
              name="logo"
              render={({ field, fieldState }) => {
                const logoUrl = field.value?.trim() ?? ""

                return (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Logo</FieldLabel>
                    <FieldContent>
                      <InputGroup>
                        {logoUrl ? (
                          <InputGroupAddon>
                            <Avatar className="size-5 rounded-full after:rounded-full">
                              <AvatarImage
                                src={logoUrl}
                                alt=""
                                className="rounded-full"
                              />
                              <AvatarFallback className="rounded-full text-[10px] font-semibold">
                                {organization.name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                          </InputGroupAddon>
                        ) : null}
                        <InputGroupInput
                          id={field.name}
                          aria-invalid={fieldState.invalid}
                          type="url"
                          placeholder="https://exemplo.com/logo.png"
                          disabled={isDisabled}
                          {...field}
                        />
                        <InputGroupAddon align="inline-end">
                          <InputGroupButton
                            type="button"
                            size="icon-xs"
                            disabled={isDisabled}
                            aria-label="Gerar logo aleatório"
                            onClick={() => {
                              field.onChange(createDefaultOrganizationLogo())
                            }}
                          >
                            <DicesIcon />
                          </InputGroupButton>
                        </InputGroupAddon>
                      </InputGroup>
                    </FieldContent>
                    {fieldState.error ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : (
                      <FieldDescription>
                        Cole uma URL ou gere um logo aleatório.
                      </FieldDescription>
                    )}
                  </Field>
                )
              }}
            />
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end pt-(--card-spacing)">
          <Button
            type="submit"
            disabled={isSubmitting || !isDirty || !canUpdate}
          >
            {isSubmitting ? <Spinner /> : <CheckIcon />}
            {isSubmitting ? "Salvando..." : "Salvar alterações"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
