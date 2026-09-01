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

import { CustomerAnamnesisSection } from "./customer-anamnesis-section"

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
      <div className="flex min-h-12 items-center justify-between gap-4 px-(--card-spacing) py-2">
        <span className="min-w-0 text-sm text-foreground">
          {question.label}
        </span>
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
      <div className="flex flex-col gap-2 px-(--card-spacing) py-3">
        <div className="flex items-center justify-between gap-4">
          <label htmlFor={fieldId} className="min-w-0 text-sm text-foreground">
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
          placeholder="Detalhe (opcional)"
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
      <div className="flex flex-col gap-2 px-(--card-spacing) py-3">
        <label htmlFor={fieldId} className="text-sm text-foreground">
          {question.label}
        </label>
        <Textarea
          id={fieldId}
          value={text}
          rows={3}
          disabled={isDisabled}
          maxLength={ANAMNESIS_ANSWER_TEXT_MAX}
          onChange={(event) =>
            onChange(question.id, { text: event.target.value })
          }
        />
      </div>
    )
  }

  return (
    <div className="flex min-h-12 flex-col gap-2 px-(--card-spacing) py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <label
        htmlFor={fieldId}
        className="min-w-0 text-sm text-foreground sm:shrink-0"
      >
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

export function CustomerAnamnesisForm({
  sections,
  answers,
  isDisabled,
  onChange,
}: CustomerAnamnesisFormProps) {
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
            {section.questions.map((question) => (
              <QuestionField
                key={question.id}
                question={question}
                answers={answers}
                isDisabled={isDisabled}
                onChange={onChange}
              />
            ))}
          </CustomerAnamnesisSection>
        )
      })}
    </div>
  )
}
