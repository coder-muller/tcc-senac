"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import {
  customerAnamnesis,
  customers,
  organizations,
  users,
} from "@/lib/db/schema"

import { requireAnamnesisAccess } from "./anamnesis-access"
import {
  customerAnamnesisIdSchema,
  type AnamnesisRecord,
  type CustomerAnamnesisView,
} from "./anamnesis-schema"
import { loadAnamnesisTemplate } from "./load-anamnesis-template"

export async function getCustomerAnamnesis(input: {
  customerId: string
}): Promise<{ data: CustomerAnamnesisView } | { error: string }> {
  const result = customerAnamnesisIdSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireAnamnesisAccess(
    "anamnesis",
    "read",
    "Você não tem permissão para ver a anamnese"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const organizationId = context.data.organizationId
  const { customerId } = result.data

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

  const [organizationRow, template, anamnesisRow] = await Promise.all([
    db
      .select({ name: organizations.name })
      .from(organizations)
      .where(eq(organizations.id, organizationId))
      .limit(1)
      .then((rows) => rows[0]),
    loadAnamnesisTemplate(organizationId),
    db
      .select({
        answers: customerAnamnesis.answers,
        updatedAt: customerAnamnesis.updatedAt,
        updatedByName: users.name,
        updatedByImage: users.image,
      })
      .from(customerAnamnesis)
      .leftJoin(users, eq(customerAnamnesis.updatedByUserId, users.id))
      .where(
        and(
          eq(customerAnamnesis.customerId, customerId),
          eq(customerAnamnesis.organizationId, organizationId)
        )
      )
      .limit(1)
      .then((rows) => rows[0]),
  ])

  const record: AnamnesisRecord = anamnesisRow
    ? {
        answers: anamnesisRow.answers,
        updatedAt: anamnesisRow.updatedAt,
        updatedBy: anamnesisRow.updatedByName
          ? {
              name: anamnesisRow.updatedByName,
              image: anamnesisRow.updatedByImage ?? null,
            }
          : null,
      }
    : {
        answers: {},
        updatedAt: null,
        updatedBy: null,
      }

  return {
    data: {
      customer,
      organizationName: organizationRow?.name ?? "",
      template,
      record,
    },
  }
}
