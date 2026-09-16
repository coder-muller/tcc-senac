"use client"

import {
  answerChecked,
  answerText,
  countAnsweredQuestions,
} from "@/lib/anamnesis/answers"
import {
  ANAMNESIS_ANSWER_TEXT_MAX,
  type AnamnesisAnswers,
  type AnamnesisQuestion,
  type AnamnesisSection,
} from "@/server/anamnesis/anamnesis-schema"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

type CustomerAnamnesisFormProps = {
  sections: AnamnesisSection[]
  answers: AnamnesisAnswers
  isDisabled: boolean
  onChange: (
    questionId: string,
    value: { checked?: boolean; text?: string }
  ) => void
}

function BooleanChoice({
  label,
  value,
  isDisabled,
  onChange,
}: {
  label: string
  value: boolean | null
  isDisabled: boolean
  onChange: (checked: boolean | undefined) => void
}) {
  return (
    <ToggleGroup
      value={value === null ? [] : [value ? "yes" : "no"]}
      variant="outline"
      size="sm"
      spacing={0}
      disabled={isDisabled}
      aria-label={label}
      className="shrink-0"
      onValueChange={(next) => {
        const selected = next[0]

        if (selected === "yes") onChange(true)
        else if (selected === "no") onChange(false)
        else onChange(undefined)
      }}
    >
      <ToggleGroupItem value="yes" className="px-4">
        Sim
      </ToggleGroupItem>
      <ToggleGroupItem value="no" className="px-4">
        Não
      </ToggleGroupItem>
    </ToggleGroup>
  )
}

function QuestionField({
  question,
  answers,
  isDisabled,
  onChange,
}: {
  question: AnamnesisQuestion
  answers: AnamnesisAnswers
  isDisabled: boolean
  onChange: CustomerAnamnesisFormProps["onChange"]
}) {
  const fieldId = `anamnesis-${question.id}`
  const text = answerText(answers, question.id)
  const checked = answerChecked(answers, question.id)

  if (question.type === "boolean") {
    return (
      <div className="flex min-h-13 items-center justify-between gap-4 px-5 py-2">
        <span className="min-w-0 text-sm">{question.label}</span>
        <BooleanChoice
          label={question.label}
          value={checked}
          isDisabled={isDisabled}
          onChange={(next) => onChange(question.id, { checked: next, text })}
        />
      </div>
    )
  }

  if (question.type === "boolean_detail") {
    return (
      <div className="flex flex-col gap-2.5 px-5 py-3">
        <div className="flex min-h-8 items-center justify-between gap-4">
          <label htmlFor={fieldId} className="min-w-0 text-sm">
            {question.label}
          </label>
          <BooleanChoice
            label={question.label}
            value={checked}
            isDisabled={isDisabled}
            onChange={(next) => onChange(question.id, { checked: next, text })}
          />
        </div>
        <Input
          id={fieldId}
          value={text}
          disabled={isDisabled}
          maxLength={ANAMNESIS_ANSWER_TEXT_MAX}
          placeholder="Detalhe, se houver"
          onChange={(event) =>
            onChange(question.id, {
              checked: checked ?? undefined,
              text: event.target.value,
            })
          }
        />
      </div>
    )
  }

  if (question.type === "long_text") {
    return (
      <div className="flex flex-col gap-2.5 px-5 py-3">
        <label htmlFor={fieldId} className="text-sm">
          {question.label}
        </label>
        <Textarea
          id={fieldId}
          value={text}
          rows={3}
          disabled={isDisabled}
          maxLength={ANAMNESIS_ANSWER_TEXT_MAX}
          placeholder="Escreva aqui"
          onChange={(event) =>
            onChange(question.id, { text: event.target.value })
          }
        />
      </div>
    )
  }

  return (
    <div className="flex min-h-13 flex-col gap-2 px-5 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <label htmlFor={fieldId} className="min-w-0 text-sm sm:shrink-0">
        {question.label}
      </label>
      <Input
        id={fieldId}
        value={text}
        disabled={isDisabled}
        maxLength={ANAMNESIS_ANSWER_TEXT_MAX}
        className="sm:max-w-xs"
        onChange={(event) =>
          onChange(question.id, { text: event.target.value })
        }
      />
    </div>
  )
}

/**
 * One continuous sheet: sections are headings with a divider, not cards,
 * so the form reads top to bottom like the printed one does.
 */
export function CustomerAnamnesisForm({
  sections,
  answers,
  isDisabled,
  onChange,
}: CustomerAnamnesisFormProps) {
  return (
    <div className="flex flex-col divide-y">
      {sections.map((section) => {
        const { total, answered } = countAnsweredQuestions([section], answers)

        return (
          <section key={section.id} aria-label={section.title}>
            <div className="sticky top-14 z-10 flex items-center justify-between gap-3 border-b bg-card/95 px-5 py-2.5 backdrop-blur-sm">
              <h3 className="truncate text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {section.title}
              </h3>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {answered}/{total}
              </span>
            </div>
            <div className="divide-y">
              {section.questions.map((question) => (
                <QuestionField
                  key={question.id}
                  question={question}
                  answers={answers}
                  isDisabled={isDisabled}
                  onChange={onChange}
                />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
