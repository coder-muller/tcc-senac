"use client"

import { useState } from "react"
import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"
import {
  CheckIcon,
  ChevronDownIcon,
  ClipboardPlusIcon,
  PencilIcon,
  PrinterIcon,
} from "lucide-react"
import { toast } from "sonner"

import { useCustomerAnamnesis } from "@/hooks/use-customer-anamnesis"
import { countAnsweredQuestions, formatAnswer } from "@/lib/anamnesis/answers"
import type {
  AnamnesisAnswers,
  AnamnesisSection,
} from "@/server/anamnesis/anamnesis-schema"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

import { CustomerAnamnesisForm } from "./customer-anamnesis-form"
import { CustomerAnamnesisSection } from "./customer-anamnesis-section"

type CustomerAnamnesisPanelProps = {
  customerId: string
  canFill: boolean
}

function ReadView({
  sections,
  answers,
}: {
  sections: AnamnesisSection[]
  answers: AnamnesisAnswers
}) {
  return (
    <div className="flex flex-col gap-4">
      {sections.map((section) => {
        const { total, answered } = countAnsweredQuestions([section], answers)

        return (
          <CustomerAnamnesisSection
            key={section.id}
            title={section.title}
            answered={answered}
            total={total}
          >
            {section.questions.map((question) => {
              const value = formatAnswer(answers, question)

              if (question.type === "long_text") {
                return (
                  <div
                    key={question.id}
                    className="flex flex-col gap-1 px-(--card-spacing) py-3"
                  >
                    <p className="text-xs text-muted-foreground">
                      {question.label}
                    </p>
                    <p className="text-sm whitespace-pre-wrap text-foreground">
                      {value || (
                        <span className="text-muted-foreground">
                          Não informado
                        </span>
                      )}
                    </p>
                  </div>
                )
              }

              return (
                <div
                  key={question.id}
                  className="flex min-h-11 items-center justify-between gap-6 px-(--card-spacing) py-2"
                >
                  <p className="min-w-0 text-sm text-muted-foreground">
                    {question.label}
                  </p>
                  <p className="min-w-0 shrink-0 text-right text-sm text-foreground">
                    {value || <span className="text-muted-foreground">—</span>}
                  </p>
                </div>
              )
            })}
          </CustomerAnamnesisSection>
        )
      })}
    </div>
  )
}

export function CustomerAnamnesisPanel({
  customerId,
  canFill,
}: CustomerAnamnesisPanelProps) {
  const {
    anamnesis,
    isLoadingAnamnesis,
    errorAnamnesis,
    refetchAnamnesis,
    saveAnamnesis,
  } = useCustomerAnamnesis(customerId)

  const [draft, setDraft] = useState<AnamnesisAnswers | null>(null)

  if (isLoadingAnamnesis) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (errorAnamnesis || !anamnesis) {
    return (
      <ListErrorState
        title="Não foi possível carregar a anamnese"
        onRetry={() => void refetchAnamnesis()}
      />
    )
  }

  const { template, record } = anamnesis
  const sections = template.sections.filter(
    (section) => section.questions.length > 0
  )
  const { total, answered } = countAnsweredQuestions(sections, record.answers)
  const isEditing = draft !== null

  if (total === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ClipboardPlusIcon />
          </EmptyMedia>
          <EmptyTitle>Modelo de anamnese vazio</EmptyTitle>
          <EmptyDescription>
            Cadastre as perguntas padrão nas configurações para começar a
            preencher a ficha dos clientes.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <Link href="/settings/anamnesis">Configurar perguntas</Link>
            }
          />
        </EmptyContent>
      </Empty>
    )
  }

  function handleChange(
    questionId: string,
    value: { checked?: boolean; text?: string }
  ) {
    setDraft((current) => ({
      ...(current ?? {}),
      [questionId]: {
        ...(value.checked === undefined ? {} : { checked: value.checked }),
        ...(value.text === undefined ? {} : { text: value.text }),
      },
    }))
  }

  async function handleSave() {
    if (!draft) return

    try {
      await saveAnamnesis.mutateAsync(draft)
      setDraft(null)
      toast.success("Anamnese salva")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar a anamnese"
      )
    }
  }

  const meta = record.updatedAt
    ? `Atualizada ${formatDistanceToNow(record.updatedAt, {
        addSuffix: true,
        locale: ptBR,
      })}${record.updatedBy ? ` por ${record.updatedBy.name}` : ""}`
    : "Ainda não preenchida"

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-foreground">{meta}</p>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {answered} de {total} respondidas
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isEditing ? (
            <>
              <Button
                variant="ghost"
                disabled={saveAnamnesis.isPending}
                onClick={() => setDraft(null)}
              >
                Cancelar
              </Button>
              <Button
                disabled={saveAnamnesis.isPending}
                onClick={() => void handleSave()}
              >
                {saveAnamnesis.isPending ? (
                  <Spinner />
                ) : (
                  <CheckIcon data-icon="inline-start" />
                )}
                {saveAnamnesis.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </>
          ) : (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="outline">
                      <PrinterIcon data-icon="inline-start" />
                      Imprimir
                      <ChevronDownIcon data-icon="inline-end" />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    nativeButton={false}
                    render={
                      <Link
                        href={`/customers/${customerId}/anamnesis/print?mode=filled`}
                        target="_blank"
                      >
                        Ficha preenchida
                      </Link>
                    }
                  />
                  <DropdownMenuItem
                    nativeButton={false}
                    render={
                      <Link
                        href={`/customers/${customerId}/anamnesis/print?mode=blank`}
                        target="_blank"
                      >
                        Ficha em branco
                      </Link>
                    }
                  />
                </DropdownMenuContent>
              </DropdownMenu>

              {canFill ? (
                <Button onClick={() => setDraft(record.answers)}>
                  <PencilIcon data-icon="inline-start" />
                  Editar
                </Button>
              ) : null}
            </>
          )}
        </div>
      </div>

      {isEditing ? (
        <CustomerAnamnesisForm
          sections={sections}
          answers={draft}
          isDisabled={saveAnamnesis.isPending}
          onChange={handleChange}
        />
      ) : (
        <ReadView sections={sections} answers={record.answers} />
      )}
    </div>
  )
}
