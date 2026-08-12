"use client"

import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { ChevronDownIcon } from "lucide-react"
import { toast } from "sonner"

import {
  inviteMemberSchema,
  type InviteMemberInput,
} from "@/server/organizations/organization-schema"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Field,
  FieldContent,
  FieldError,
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
import { Spinner } from "@/components/ui/spinner"

import { assignableRoles } from "./utils"

type InviteMemberFormProps = {
  onInvite: (input: InviteMemberInput, onSuccess: () => void) => void
  isPending: boolean
  disabled?: boolean
}

export function InviteMemberForm({
  onInvite,
  isPending,
  disabled = false,
}: InviteMemberFormProps) {
  const form = useForm<InviteMemberInput>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: { email: "", role: "member" },
  })

  const isSubmitting = form.formState.isSubmitting || isPending
  const isDisabled = disabled || isSubmitting

  function onSubmit(data: InviteMemberInput) {
    onInvite(data, () => {
      toast.success(`Convite criado para ${data.email}`)
      form.reset({ email: "", role: "member" })
    })
  }

  return (
    <Collapsible className="group/collapsible">
      <Card className="gap-0">
        <CollapsibleTrigger
          nativeButton={false}
          render={<CardHeader />}
          className="w-full cursor-pointer outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          <CardTitle>Convidar membros</CardTitle>
          <CardDescription>
            A pessoa vê o convite ao entrar com este e-mail.
          </CardDescription>
          <CardAction className="self-center">
            <ChevronDownIcon
              aria-hidden
              className="size-4 text-muted-foreground transition-transform duration-200 ease-out-strong group-data-open/collapsible:rotate-180 motion-reduce:transition-none"
            />
          </CardAction>
        </CollapsibleTrigger>
        <CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-out-strong data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-[opacity] [&[hidden]:not([hidden='until-found'])]:hidden">
          <CardContent className="pt-(--card-spacing)">
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex flex-col gap-3 sm:flex-row sm:items-start"
            >
              <Controller
                control={form.control}
                name="email"
                render={({ field, fieldState }) => (
                  <Field
                    className="min-w-0 flex-1"
                    data-invalid={fieldState.invalid}
                  >
                    <FieldLabel htmlFor={field.name}>E-mail</FieldLabel>
                    <FieldContent>
                      <Input
                        id={field.name}
                        type="email"
                        aria-invalid={fieldState.invalid}
                        placeholder="nome@estudio.com"
                        disabled={isDisabled}
                        {...field}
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
                  <Field className="sm:w-44" data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Papel</FieldLabel>
                    <FieldContent>
                      <Select
                        items={assignableRoles}
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={isDisabled}
                      >
                        <SelectTrigger
                          id={field.name}
                          className="w-full"
                          aria-invalid={fieldState.invalid}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent alignItemWithTrigger={false}>
                          <SelectGroup>
                            {assignableRoles.map((role) => (
                              <SelectItem key={role.value} value={role.value}>
                                {role.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </FieldContent>
                    {fieldState.error ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : null}
                  </Field>
                )}
              />

              <div className="flex w-full flex-col gap-1.5 sm:w-auto">
                <FieldLabel
                  aria-hidden
                  className="hidden sm:invisible sm:inline-block sm:select-none"
                >
                  Papel
                </FieldLabel>
                <Button
                  type="submit"
                  disabled={isDisabled}
                  className="w-full sm:w-auto"
                >
                  {isSubmitting ? <Spinner /> : null}
                  {isSubmitting ? "Convidando..." : "Convidar"}
                </Button>
              </div>
            </form>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}
