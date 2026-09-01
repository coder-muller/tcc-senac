"use server"

import { and, eq, isNull } from "drizzle-orm"

import { db } from "@/lib/db"
import {
  anamnesisQuestions,
  customerAnamnesis,
  customers,
  users,
} from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireAnamnesisAccess } from "./anamnesis-access"
import {
  updateCustomerAnamnesisSchema,
  type AnamnesisAnswers,
  type AnamnesisRecord,
  type UpdateCustomerAnamnesisInput,
} from "./anamnesis-schema"

function sanitizeAnamnesisAnswers(
  answers: AnamnesisAnswers,
  activeQuestionIds: Set<string>
): AnamnesisAnswers {
  const sanitized: AnamnesisAnswers = {}

  for (const [questionId, answer] of Object.entries(answers)) {
    if (!activeQuestionIds.has(questionId)) {
      continue
    }

    const text =
      typeof answer.text === "string" && answer.text.trim() !== ""
        ? answer.text.trim()
        : undefined
    const checked =
      typeof answer.checked === "boolean" ? answer.checked : undefined

    if (checked === undefined && text === undefined) {
      continue
    }

    sanitized[questionId] = {
      ...(checked !== undefined ? { checked } : {}),
      ...(text !== undefined ? { text } : {}),
    }
  }

  return sanitized
}

// Archiving hides a question but keeps what was already answered, so the
// payload carries over every stored key that no active question owns.
function mergeInactiveAnswers(
  sanitized: AnamnesisAnswers,
  previousAnswers: AnamnesisAnswers,
  activeQuestionIds: Set<string>
): AnamnesisAnswers {
  const merged: AnamnesisAnswers = { ...sanitized }

  for (const [questionId, answer] of Object.entries(previousAnswers)) {
    if (activeQuestionIds.has(questionId)) {
      continue
    }

    merged[questionId] = answer
  }

  return merged
}

export async function updateCustomerAnamnesis(
  input: UpdateCustomerAnamnesisInput
): Promise<{ data: AnamnesisRecord } | { error: string }> {
  const result = updateCustomerAnamnesisSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireAnamnesisAccess(
    "anamnesis",
    "update",
    "Você não tem permissão para editar a anamnese"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const organizationId = context.data.organizationId
  const { customerId, answers } = result.data

  const [customer] = await db
    .select({ id: customers.id, name: customers.name })
    .from(customers)
    .where(
      and(
        eq(customers.id, customerId),
        eq(customers.organizationId, organizationId)
      )
    )
    .limit(1)

  if (!customer) {
    return { error: "Cliente não encontrado" }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const activeQuestionRows = await db
    .select({ id: anamnesisQuestions.id })
    .from(anamnesisQuestions)
    .where(
      and(
        eq(anamnesisQuestions.organizationId, organizationId),
        isNull(anamnesisQuestions.archivedAt)
      )
    )

  const activeQuestionIds = new Set(
    activeQuestionRows.map((question) => question.id)
  )
  const sanitizedAnswers = sanitizeAnamnesisAnswers(answers, activeQuestionIds)

  const now = new Date()

  try {
    const [existingRow] = await db
      .select({ answers: customerAnamnesis.answers })
      .from(customerAnamnesis)
      .where(
        and(
          eq(customerAnamnesis.customerId, customerId),
          eq(customerAnamnesis.organizationId, organizationId)
        )
      )
      .limit(1)

    const previousAnswers = existingRow?.answers ?? {}
    const nextAnswers = mergeInactiveAnswers(
      sanitizedAnswers,
      previousAnswers,
      activeQuestionIds
    )

    const [upserted] = await db
      .insert(customerAnamnesis)
      .values({
        customerId,
        organizationId,
        answers: nextAnswers,
        updatedByUserId: context.data.userId,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: customerAnamnesis.customerId,
        set: {
          answers: nextAnswers,
          updatedByUserId: context.data.userId,
          updatedAt: now,
        },
      })
      .returning({
        updatedAt: customerAnamnesis.updatedAt,
      })

    if (!upserted) {
      return { error: "Não foi possível salvar a anamnese" }
    }

    const [updatedByUser] = await db
      .select({ name: users.name, image: users.image })
      .from(users)
      .where(eq(users.id, context.data.userId))
      .limit(1)

    await tryRecordAuditLog({
      organizationId,
      actor,
      action: "anamnesis.update",
      entityType: "anamnesis",
      entityId: customerId,
      entityLabel: customer.name,
      previous: { answers: previousAnswers },
      next: { answers: nextAnswers },
    })

    return {
      data: {
        answers: sanitizedAnswers,
        updatedAt: upserted.updatedAt,
        updatedBy: updatedByUser
          ? {
              name: updatedByUser.name,
              image: updatedByUser.image ?? null,
            }
          : null,
      },
    }
  } catch {
    return { error: "Não foi possível salvar a anamnese" }
  }
}
