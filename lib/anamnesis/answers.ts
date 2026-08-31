import type {
  AnamnesisAnswers,
  AnamnesisQuestion,
  AnamnesisSection,
} from "@/server/anamnesis/anamnesis-schema"

export function answerText(answers: AnamnesisAnswers, questionId: string) {
  return answers[questionId]?.text ?? ""
}

export function answerChecked(answers: AnamnesisAnswers, questionId: string) {
  const value = answers[questionId]?.checked

  return typeof value === "boolean" ? value : null
}

export function isAnswered(
  answers: AnamnesisAnswers,
  question: AnamnesisQuestion
) {
  if (question.type === "boolean" || question.type === "boolean_detail") {
    return (
      answerChecked(answers, question.id) !== null ||
      answerText(answers, question.id).length > 0
    )
  }

  return answerText(answers, question.id).length > 0
}

/** Single-line rendering used by the read view and the printed sheet. */
export function formatAnswer(
  answers: AnamnesisAnswers,
  question: AnamnesisQuestion
) {
  const text = answerText(answers, question.id)
  const checked = answerChecked(answers, question.id)

  if (question.type === "short_text" || question.type === "long_text") {
    return text
  }

  const label = checked === null ? "" : checked ? "Sim" : "Não"

  if (question.type === "boolean_detail" && text) {
    return label ? `${label} — ${text}` : text
  }

  return label
}

export function countAnsweredQuestions(
  sections: AnamnesisSection[],
  answers: AnamnesisAnswers
) {
  let total = 0
  let answered = 0

  for (const section of sections) {
    for (const question of section.questions) {
      total += 1

      if (isAnswered(answers, question)) {
        answered += 1
      }
    }
  }

  return { total, answered }
}
