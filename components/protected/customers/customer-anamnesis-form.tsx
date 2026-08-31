"use client"

import { answerChecked, answerText } from "@/lib/anamnesis/answers"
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
  question,
  value,
  isDisabled,
  onChange,
}: {
  question: AnamnesisQuestion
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
      aria-label={question.label}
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

export function CustomerAnamnesisForm({
  sections,
  answers,
  isDisabled,
  onChange,
}: CustomerAnamnesisFormProps) {
  return (
    <div className="flex flex-col gap-8">
      {sections.map((section) => (
        <section key={section.id} className="flex flex-col gap-3">
          <h3 className="text-xs font-medium text-muted-foreground">
            {section.title}
          </h3>

          <div className="flex flex-col gap-4">
            {section.questions.map((question) => {
              const fieldId = `anamnesis-${question.id}`
              const text = answerText(answers, question.id)
              const checked = answerChecked(answers, question.id)

              if (question.type === "boolean") {
                return (
                  <div
                    key={question.id}
                    className="flex flex-wrap items-center justify-between gap-3"
                  >
                    <span className="text-sm text-foreground">
                      {question.label}
                    </span>
                    <BooleanChoice
                      question={question}
                      value={checked}
                      isDisabled={isDisabled}
                      onChange={(next) =>
                        onChange(question.id, { checked: next, text })
                      }
                    />
                  </div>
                )
              }

              if (question.type === "boolean_detail") {
                return (
                  <div key={question.id} className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label
                        htmlFor={fieldId}
                        className="text-sm text-foreground"
                      >
                        {question.label}
                      </label>
                      <BooleanChoice
                        question={question}
                        value={checked}
                        isDisabled={isDisabled}
                        onChange={(next) =>
                          onChange(question.id, { checked: next, text })
                        }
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

              return (
                <div key={question.id} className="flex flex-col gap-1.5">
                  <label htmlFor={fieldId} className="text-sm text-foreground">
                    {question.label}
                  </label>
                  {question.type === "long_text" ? (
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
                  ) : (
                    <Input
                      id={fieldId}
                      value={text}
                      disabled={isDisabled}
                      maxLength={ANAMNESIS_ANSWER_TEXT_MAX}
                      onChange={(event) =>
                        onChange(question.id, { text: event.target.value })
                      }
                    />
                  )}
                </div>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
