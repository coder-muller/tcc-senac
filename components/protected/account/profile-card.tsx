"use client"

import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { socialProviders } from "@/components/auth/social-providers"
import { ChangeEmailDialog } from "@/components/protected/account/change-email-dialog"
import { ReauthDialog } from "@/components/protected/account/reauth-buttons"
import { useDialogGate } from "@/components/protected/account/use-dialog-gate"
import { AvatarEditor } from "@/components/protected/avatars/avatar-editor"
import { AvatarFallback } from "@/components/ui/avatar"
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
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useAccount } from "@/hooks/use-account"

const NAME_MIN = 6
const NAME_MAX = 64

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(NAME_MIN, `Use pelo menos ${NAME_MIN} caracteres.`)
    .max(NAME_MAX, `Use no máximo ${NAME_MAX} caracteres.`),
})

type ProfileValues = z.infer<typeof profileSchema>

function getInitials(name: string) {
  return name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function ProfileCard({
  user,
  sessionCreatedAt,
}: {
  user: { name: string; email: string; image: string | null; createdAt: Date }
  sessionCreatedAt: Date
}) {
  const { updateUserMutation } = useAccount()
  const emailGate = useDialogGate(sessionCreatedAt)
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name },
  })

  const isSaving = updateUserMutation.isPending
  const isDirty = form.formState.isDirty

  function onSubmit({ name }: ProfileValues) {
    updateUserMutation.mutate(
      { name },
      {
        onSuccess: (result) => {
          form.reset({ name: result.name })
          toast.success("Nome atualizado")
        },
        onError: (error) => {
          toast.error("Não foi possível atualizar o nome", {
            description: error.message,
          })
        },
      }
    )
  }

  return (
    <Card className="gap-0 py-0">
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <CardContent className="gap-6 py-6">
          <AvatarEditor
            target="user"
            src={user.image}
            avatarClassName="size-12"
            uploadLabel="Alterar foto"
            fallback={
              <AvatarFallback className="text-sm font-medium">
                {getInitials(user.name)}
              </AvatarFallback>
            }
          >
            <p className="truncate font-medium">{user.name}</p>
            <ConnectedVia />
            <p className="text-xs text-muted-foreground">
              No Moment desde{" "}
              {format(user.createdAt, "MMMM 'de' yyyy", { locale: ptBR })}
            </p>
          </AvatarEditor>

          <FieldGroup className="gap-5">
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="account-name">Nome</FieldLabel>
                  <Input
                    {...field}
                    id="account-name"
                    autoComplete="name"
                    maxLength={NAME_MAX}
                    disabled={isSaving}
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid ? (
                    <FieldError errors={[fieldState.error]} />
                  ) : (
                    <FieldDescription>
                      Como você aparece para a sua equipe.
                    </FieldDescription>
                  )}
                </Field>
              )}
            />

            <Field>
              <FieldLabel htmlFor="account-email">Email</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="account-email"
                  type="email"
                  value={user.email}
                  readOnly
                  aria-describedby="account-email-hint"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="button"
                    variant="ghost"
                    onClick={emailGate.open}
                  >
                    Alterar
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription id="account-email-hint">
                O email da sua conta. Enviamos um código para confirmar a troca.
              </FieldDescription>
            </Field>
          </FieldGroup>
        </CardContent>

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
      </form>

      {/* Outside the form: a portaled form would submit it through React. */}
      <ChangeEmailDialog
        key={emailGate.generation}
        open={emailGate.formOpen}
        onOpenChange={(next) => (next ? emailGate.open() : emailGate.close())}
        onSessionExpired={emailGate.expire}
      />
      <ReauthDialog
        open={emailGate.reauthOpen}
        onOpenChange={emailGate.setReauthOpen}
        action="alterar o email"
        email={user.email}
      />
    </Card>
  )
}

function ConnectedVia() {
  const { linkedAccounts, isLoadingLinkedAccounts } = useAccount()

  if (isLoadingLinkedAccounts) {
    return <Skeleton className="my-0.5 h-4 w-36" />
  }

  const linked = socialProviders.filter(({ id }) =>
    linkedAccounts.some((account) => account.providerId === id)
  )

  if (linked.length === 0) return null

  return (
    <p className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
      <span className="flex shrink-0 items-center gap-1" aria-hidden>
        {linked.map(({ id, icon: Icon }) => (
          <Icon key={id} className="size-3.5" />
        ))}
      </span>
      <span className="truncate">
        Conectado via {linked.map(({ label }) => label).join(" e ")}
      </span>
    </p>
  )
}
