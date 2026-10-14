"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"

import { useCustomerAnamnesis } from "@/hooks/use-customer-anamnesis"
import { answerChecked, answerText } from "@/lib/anamnesis/answers"
import { cn } from "@/lib/utils"
import type {
  AnamnesisAnswers,
  AnamnesisQuestion,
  AnamnesisSection,
} from "@/server/anamnesis/anamnesis-schema"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowLeft02Icon, PrinterIcon } from "@hugeicons/core-free-icons"

type PrintMode = "filled" | "blank"

function CheckBox({ marked }: { marked: boolean }) {
  return (
    <span
      aria-hidden
      className="inline-flex size-[10px] shrink-0 translate-y-px items-center justify-center border border-black text-[8px] leading-none"
    >
      {marked ? "×" : ""}
    </span>
  )
}

function BooleanChoices({ value }: { value: boolean | null }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2.5">
      <span className="inline-flex items-center gap-1">
        <CheckBox marked={value === true} /> Sim
      </span>
      <span className="inline-flex items-center gap-1">
        <CheckBox marked={value === false} /> Não
      </span>
    </span>
  )
}

function FilledLine({ value }: { value: string }) {
  return (
    <span className="min-w-0 flex-1 border-b border-black/60 pb-px break-words">
      {value}
    </span>
  )
}

function PrintQuestion({
  question,
  answers,
  mode,
}: {
  question: AnamnesisQuestion
  answers: AnamnesisAnswers
  mode: PrintMode
}) {
  const text = mode === "filled" ? answerText(answers, question.id) : ""
  const checked = mode === "filled" ? answerChecked(answers, question.id) : null

  if (question.type === "boolean") {
    return (
      <div className="flex items-center justify-between gap-3 py-px">
        <span>{question.label}</span>
        <BooleanChoices value={checked} />
      </div>
    )
  }

  if (question.type === "boolean_detail") {
    return (
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 py-px">
        <span className="shrink-0">{question.label}</span>
        <BooleanChoices value={checked} />
        <FilledLine value={text} />
      </div>
    )
  }

  if (question.type === "long_text") {
    return (
      <div className="flex flex-col gap-0.5 py-px">
        <span>{question.label}:</span>
        <p className="min-h-[9mm] border border-black/60 px-1.5 py-1 whitespace-pre-wrap">
          {text}
        </p>
      </div>
    )
  }

  return (
    <div className="flex items-baseline gap-2 py-px">
      <span className="shrink-0">{question.label}:</span>
      <FilledLine value={text} />
    </div>
  )
}

function PrintSection({
  section,
  answers,
  mode,
}: {
  section: AnamnesisSection
  answers: AnamnesisAnswers
  mode: PrintMode
}) {
  const isChecklist = section.questions.every(
    (question) => question.type === "boolean"
  )

  return (
    <section className="flex flex-col gap-0.5">
      <h2 className="border-b border-black pb-0.5 text-[9pt] font-bold tracking-wide uppercase">
        {section.title}
      </h2>
      <div
        className={cn(
          "pt-0.5",
          isChecklist
            ? "grid grid-cols-2 gap-x-8 print:grid-cols-3 print:gap-x-6"
            : "flex flex-col"
        )}
      >
        {section.questions.map((question) => (
          <PrintQuestion
            key={question.id}
            question={question}
            answers={answers}
            mode={mode}
          />
        ))}
      </div>
    </section>
  )
}

export function CustomerAnamnesisPrint() {
  const params = useParams<{ customerId: string }>()
  const searchParams = useSearchParams()
  const mode: PrintMode =
    searchParams.get("mode") === "blank" ? "blank" : "filled"

  const { anamnesis, isLoadingAnamnesis, errorAnamnesis, refetchAnamnesis } =
    useCustomerAnamnesis(params.customerId)

  // The sheet opens in its own tab; once the print dialog closes, whether it
  // printed or not, the tab has done its job. `window.close` only works on
  // tabs a script opened, which is exactly this one.
  useEffect(() => {
    function handleAfterPrint() {
      window.close()
    }

    window.addEventListener("afterprint", handleAfterPrint)
    return () => window.removeEventListener("afterprint", handleAfterPrint)
  }, [])

  if (isLoadingAnamnesis) {
    return (
      <div className="mx-auto flex w-full max-w-[210mm] flex-col gap-4">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-[240mm] w-full rounded-lg" />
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

  const { customer, organizationName, template, record } = anamnesis
  const sections = template.sections.filter(
    (section) => section.questions.length > 0
  )
  const { term } = template

  return (
    <div className="flex flex-col gap-4">
      <div
        data-print-hidden
        className="mx-auto flex w-full max-w-[210mm] items-center justify-between gap-3"
      >
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={
            <Link href={`/customers/${customer.id}/anamnesis`}>
              <HugeiconsIcon
                icon={ArrowLeft02Icon}
                strokeWidth={2}
                data-icon="inline-start"
              />
              Voltar
            </Link>
          }
        />
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {mode === "blank" ? "Ficha em branco" : "Ficha preenchida"}
          </span>
          <Button size="sm" onClick={() => window.print()}>
            <HugeiconsIcon
              icon={PrinterIcon}
              strokeWidth={2}
              data-icon="inline-start"
            />
            Imprimir
          </Button>
        </div>
      </div>

      <article
        data-print-sheet
        className="mx-auto w-full max-w-[210mm] rounded-lg border bg-white p-[12mm] text-[9.5pt] leading-snug text-black shadow-sm"
      >
        <header className="flex items-end justify-between gap-4 border-b border-black pb-1.5">
          <div className="flex flex-col">
            <p className="text-[8pt] tracking-wide uppercase">
              {organizationName}
            </p>
            <h1 className="text-[13pt] font-bold tracking-wide">
              Ficha de anamnese
            </h1>
          </div>
          <p className="text-[9.5pt]">
            <span className="font-medium">Paciente:</span> {customer.name}
          </p>
        </header>

        <div className="flex flex-col gap-2.5 pt-2.5">
          {sections.map((section) => (
            <PrintSection
              key={section.id}
              section={section}
              answers={record.answers}
              mode={mode}
            />
          ))}
        </div>

        {term.termEnabled ? (
          <section className="mt-3 flex flex-col gap-1.5">
            <h2 className="border-b border-black pb-0.5 text-[9pt] font-bold tracking-wide uppercase">
              Termo de responsabilidade
            </h2>
            {term.termText ? (
              <p className="text-justify text-[8.5pt] leading-snug whitespace-pre-wrap">
                {term.termText}
              </p>
            ) : null}

            <div className="mt-6 flex items-end justify-between gap-8">
              <div className="w-[58%] border-t border-black pt-0.5 text-center text-[8.5pt]">
                Assinatura do paciente ou responsável
              </div>
              <div className="text-[9.5pt]">
                {term.city ? `${term.city}, ` : ""}
                ____ / ____ / ______
              </div>
            </div>
          </section>
        ) : null}
      </article>
    </div>
  )
}
