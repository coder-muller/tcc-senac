"use client"

import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { CheckIcon } from "lucide-react"
import { toast } from "sonner"
import { z } from "zod"

import { useAccount } from "@/hooks/use-account"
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
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

interface UserInfoFormProps {
  userName: string
  userEmail: string
}

const formSchema = z.object({
  email: z.email({ message: "Endereço de e-mail inválido" }).trim(),
  name: z
    .string()
    .trim()
    .min(6, { message: "O nome deve ter pelo menos 6 caracteres" })
    .max(64, { message: "O nome deve ter no máximo 64 caracteres" }),
})

type FormSchema = z.infer<typeof formSchema>

export function UserInfoForm({ userName, userEmail }: UserInfoFormProps) {
  const { updateUserMutation } = useAccount()

  const form = useForm<FormSchema>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: userEmail,
      name: userName,
    },
  })

  function onSubmit(data: FormSchema) {
    updateUserMutation.mutate(
      { name: data.name },
      {
        onSuccess: (result) => {
          toast.success("Informações do usuário atualizadas com sucesso!")
          form.reset({ email: userEmail, name: result.name })
        },
        onError: (error) => {
          toast.error("Falha ao atualizar informações do usuário", {
            description: error.message,
          })
        },
      }
    )
  }

  const isSubmitting = updateUserMutation.isPending
  const isDirty = form.formState.isDirty

  return (
    <Card>
      <CardHeader>
        <CardTitle>Informações do usuário</CardTitle>
        <CardDescription>Atualize suas informações de perfil.</CardDescription>
      </CardHeader>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <CardContent>
          <FieldGroup>
            <Controller
              control={form.control}
              name="email"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                  <FieldContent>
                    <Input
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                      type="email"
                      placeholder="email@exemplo.com"
                      disabled={true}
                      {...field}
                    />
                  </FieldContent>
                  {fieldState.error ? (
                    <FieldError>{fieldState.error.message}</FieldError>
                  ) : (
                    <FieldDescription>
                      O seu endereço de e-mail não pode ser alterado.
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
                      placeholder="João da Silva"
                      disabled={isSubmitting}
                      {...field}
                    />
                  </FieldContent>
                  {fieldState.error && (
                    <FieldError>{fieldState.error.message}</FieldError>
                  )}
                </Field>
              )}
            />
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end pt-(--card-spacing)">
          <Button type="submit" disabled={isSubmitting || !isDirty}>
            {isSubmitting ? <Spinner /> : <CheckIcon />}
            {isSubmitting ? "Salvando..." : "Salvar alterações"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
