import { z } from "zod"

export const anamnesisQuestionTypes = [
  "short_text",
  "long_text",
  "boolean",
  "boolean_detail",
] as const

export type AnamnesisQuestionType = (typeof anamnesisQuestionTypes)[number]

export const anamnesisQuestionTypeLabels: Record<
  AnamnesisQuestionType,
  string
> = {
  short_text: "Texto curto",
  long_text: "Texto longo",
  boolean: "Sim ou não",
  boolean_detail: "Sim ou não com detalhe",
}

export const anamnesisQuestionTypeHints: Record<AnamnesisQuestionType, string> =
  {
    short_text: "Uma linha, para respostas objetivas.",
    long_text: "Várias linhas, para observações.",
    boolean: "Marca apenas sim ou não.",
    boolean_detail: "Marca sim ou não e abre um campo para detalhar.",
  }

export const ANAMNESIS_ANSWER_TEXT_MAX = 2000

export const anamnesisAnswerSchema = z.object({
  checked: z.boolean().nullish(),
  text: z
    .string()
    .max(
      ANAMNESIS_ANSWER_TEXT_MAX,
      `A resposta deve ter no máximo ${ANAMNESIS_ANSWER_TEXT_MAX} caracteres`
    )
    .nullish(),
})

export type AnamnesisAnswer = z.infer<typeof anamnesisAnswerSchema>

export const anamnesisAnswersSchema = z.record(
  z.uuid("Pergunta inválida"),
  anamnesisAnswerSchema
)

export type AnamnesisAnswers = Record<string, AnamnesisAnswer>

export type AnamnesisQuestion = {
  id: string
  sectionId: string
  label: string
  type: AnamnesisQuestionType
  position: number
  archivedAt: Date | null
}

export type AnamnesisSection = {
  id: string
  title: string
  position: number
  archivedAt: Date | null
  questions: AnamnesisQuestion[]
}

export type AnamnesisTerm = {
  termEnabled: boolean
  termText: string
  city: string
}

export type AnamnesisTemplate = {
  sections: AnamnesisSection[]
  term: AnamnesisTerm
}

export type AnamnesisPermissions = {
  canRead: boolean
  canFill: boolean
  canManageTemplate: boolean
}

export const anamnesisSectionFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "O título deve ter no mínimo 2 caracteres")
    .max(80, "O título deve ter no máximo 80 caracteres"),
})

export type AnamnesisSectionFormInput = z.input<
  typeof anamnesisSectionFormSchema
>

export const anamnesisIdSchema = z.object({
  id: z.uuid("Registro inválido"),
})

export const createAnamnesisSectionSchema = anamnesisSectionFormSchema

export const updateAnamnesisSectionSchema = anamnesisIdSchema.merge(
  anamnesisSectionFormSchema
)

export const anamnesisQuestionFormSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, "A pergunta deve ter no mínimo 2 caracteres")
    .max(200, "A pergunta deve ter no máximo 200 caracteres"),
  type: z.enum(anamnesisQuestionTypes, "Tipo inválido"),
})

export type AnamnesisQuestionFormInput = z.input<
  typeof anamnesisQuestionFormSchema
>

export const createAnamnesisQuestionSchema = anamnesisQuestionFormSchema.extend(
  {
    sectionId: z.uuid("Seção inválida"),
  }
)

export const updateAnamnesisQuestionSchema = anamnesisIdSchema.merge(
  anamnesisQuestionFormSchema
)

export const archiveAnamnesisItemSchema = anamnesisIdSchema.extend({
  archived: z.boolean(),
})

export const reorderAnamnesisSectionsSchema = z.object({
  orderedIds: z
    .array(z.uuid("Seção inválida"))
    .min(1, "Informe ao menos uma seção"),
})

export const reorderAnamnesisQuestionsSchema = z.object({
  sectionId: z.uuid("Seção inválida"),
  orderedIds: z
    .array(z.uuid("Pergunta inválida"))
    .min(1, "Informe ao menos uma pergunta"),
})

export const ANAMNESIS_TERM_TEXT_MAX = 5000

export const updateAnamnesisTermSchema = z.object({
  termEnabled: z.boolean(),
  termText: z
    .string()
    .trim()
    .max(
      ANAMNESIS_TERM_TEXT_MAX,
      `O termo deve ter no máximo ${ANAMNESIS_TERM_TEXT_MAX} caracteres`
    ),
  city: z.string().trim().max(80, "A cidade deve ter no máximo 80 caracteres"),
})

export type UpdateAnamnesisTermInput = z.input<typeof updateAnamnesisTermSchema>

export const customerAnamnesisIdSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
})

export const updateCustomerAnamnesisSchema = customerAnamnesisIdSchema.extend({
  answers: anamnesisAnswersSchema,
})

export type UpdateCustomerAnamnesisInput = z.input<
  typeof updateCustomerAnamnesisSchema
>

export type AnamnesisRecord = {
  answers: AnamnesisAnswers
  updatedAt: Date | null
  updatedBy: { name: string; image: string | null } | null
}

export type CustomerAnamnesisView = {
  customer: { id: string; name: string }
  organizationName: string
  /** Only active sections and questions, already ordered by position. */
  template: AnamnesisTemplate
  record: AnamnesisRecord
}
