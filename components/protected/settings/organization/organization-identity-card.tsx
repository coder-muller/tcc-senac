"use client"

import { useEffect } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { HugeiconsIcon } from "@hugeicons/react"
import { DiceIcon } from "@hugeicons/core-free-icons"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { useUpdateOrganization } from "@/hooks/use-organization-settings"
import { createDefaultOrganizationLogo } from "@/lib/organizations/default-organization-logo"
import {
  updateOrganizationSchema,
  type OrganizationDetails,
  type UpdateOrganizationInput,
} from "@/server/organizations/organization-schema"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"

function getInitials(name: string) {
  return name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

/**
 * Name and logo in one card, laid out like the account's profile: the avatar
 * on top previews what the fields will save, so a pasted URL or a rolled logo
 * shows up before anyone commits to it.
 */
export function OrganizationIdentityCard({
  organization,
  canUpdate,
}: {
  organization: OrganizationDetails
  canUpdate: boolean
}) {
  const router = useRouter()
  const updateOrganization = useUpdateOrganization()

  const form = useForm<UpdateOrganizationInput>({
    resolver: zodResolver(updateOrganizationSchema),
    defaultValues: {
      name: organization.name,
      logo: organization.logo ?? "",
    },
  })

  useEffect(() => {
    form.reset({ name: organization.name, logo: organization.logo ?? "" })
  }, [organization, form])

  const [watchedName, watchedLogo] = useWatch({
    control: form.control,
    name: ["name", "logo"],
  })
  const previewName = watchedName?.trim() || organization.name
  const previewLogo = watchedLogo?.trim() ?? ""

  const isSaving = updateOrganization.isPending
  const isDirty = form.formState.isDirty
  const isDisabled = !canUpdate || isSaving

  function onSubmit(data: UpdateOrganizationInput) {
    updateOrganization.mutate(data, {
      onSuccess: (result) => {
        toast.success("Empresa atualizada")
        form.reset({ name: result.name, logo: result.logo ?? "" })
        router.refresh()
      },
      onError: (error) => {
        toast.error("Não foi possível atualizar a empresa", {
          description: error.message,
        })
      },
    })
  }

  return (
    <Card className="gap-0 py-0">
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <CardContent className="gap-6 py-6">
          <div className="flex items-center gap-4">
            <Avatar className="size-14 after:rounded-full">
              {previewLogo ? <AvatarImage src={previewLogo} alt="" /> : null}
              <AvatarFallback className="bg-foreground text-base font-semibold text-background">
                {getInitials(previewName)}
              </AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="truncate font-medium">{previewName}</p>
              <p className="truncate text-sm text-muted-foreground">
                {organization.slug}
              </p>
              <p className="text-xs text-muted-foreground">
                No Moment desde{" "}
                {format(organization.createdAt, "MMMM 'de' yyyy", {
                  locale: ptBR,
                })}
              </p>
            </div>
          </div>

          <FieldGroup className="gap-5">
            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="organization-name">Nome</FieldLabel>
                  <Input
                    {...field}
                    id="organization-name"
                    placeholder="Studio Müller"
                    disabled={isDisabled}
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid ? (
                    <FieldError errors={[fieldState.error]} />
                  ) : (
                    <FieldDescription>
                      Aparece para todos os membros, no seletor de empresas.
                    </FieldDescription>
                  )}
                </Field>
              )}
            />

            <Controller
              control={form.control}
              name="logo"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="organization-logo">Logo</FieldLabel>
                  <InputGroup>
                    <InputGroupInput
                      {...field}
                      value={field.value ?? ""}
                      id="organization-logo"
                      type="url"
                      placeholder="https://exemplo.com/logo.png"
                      disabled={isDisabled}
                      aria-invalid={fieldState.invalid}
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
                        <HugeiconsIcon icon={DiceIcon} strokeWidth={2} />
                      </InputGroupButton>
                    </InputGroupAddon>
                  </InputGroup>
                  {fieldState.invalid ? (
                    <FieldError errors={[fieldState.error]} />
                  ) : (
                    <FieldDescription>
                      Cole o endereço de uma imagem ou gere um logo aleatório.
                    </FieldDescription>
                  )}
                </Field>
              )}
            />
          </FieldGroup>
        </CardContent>

        {canUpdate ? (
          <CardFooter className="justify-end gap-2 border-t bg-muted/40 py-3 [.border-t]:pt-3">
            {isDirty ? (
              <Button
                type="button"
                variant="ghost"
                disabled={isSaving}
                onClick={() => form.reset()}
              >
                Descartar
              </Button>
            ) : null}
            <Button
              type="submit"
              disabled={!isDirty || isSaving}
              aria-busy={isSaving}
            >
              {isSaving ? <Spinner data-icon="inline-start" /> : null}
              Salvar
            </Button>
          </CardFooter>
        ) : (
          <CardFooter className="border-t bg-muted/40 py-3 text-xs text-muted-foreground [.border-t]:pt-3">
            Somente proprietários e administradores podem editar a empresa.
          </CardFooter>
        )}
      </form>
    </Card>
  )
}
