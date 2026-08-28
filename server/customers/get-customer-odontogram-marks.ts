"use server"

import { and, eq, isNotNull } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerHistory } from "@/lib/db/schema"
import {
  isFdiNumber,
  parseToothSurfaces,
  uniqueSurfaces,
  type FdiNumber,
} from "@/lib/odontogram"
import { isOdontogramEnabled } from "@/server/organizations/is-odontogram-enabled"

import { requireCustomerAccess } from "./customer-access"
import {
  getCustomerOdontogramMarksSchema,
  type GetCustomerOdontogramMarksInput,
  type OdontogramMark,
} from "./customer-history-schema"
import { requireCustomerInOrganization } from "./require-customer-in-organization"

function emptyMark(toothFdi: FdiNumber): OdontogramMark {
  return {
    toothFdi,
    surfaces: [],
    hasWholeTooth: false,
    noteCount: 0,
  }
}

export async function getCustomerOdontogramMarks(
  input: GetCustomerOdontogramMarksInput
): Promise<{ data: OdontogramMark[] } | { error: string }> {
  const result = getCustomerOdontogramMarksSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCustomerAccess(
    "read",
    "Você não tem permissão para ver clientes"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const odontogramEnabled = await isOdontogramEnabled(
    context.data.organizationId
  )

  if (!odontogramEnabled) {
    return { error: "Odontograma não está ativo nesta organização" }
  }

  const customer = await requireCustomerInOrganization(
    result.data.customerId,
    context.data.organizationId
  )

  if ("error" in customer) {
    return { error: customer.error }
  }

  try {
    const rows = await db
      .select({
        toothFdi: customerHistory.toothFdi,
        toothSurfaces: customerHistory.toothSurfaces,
      })
      .from(customerHistory)
      .where(
        and(
          eq(customerHistory.organizationId, context.data.organizationId),
          eq(customerHistory.customerId, result.data.customerId),
          isNotNull(customerHistory.toothFdi)
        )
      )

    const marks = new Map<FdiNumber, OdontogramMark>()

    for (const row of rows) {
      if (!row.toothFdi || !isFdiNumber(row.toothFdi)) continue

      const current = marks.get(row.toothFdi) ?? emptyMark(row.toothFdi)
      const surfaces = parseToothSurfaces(row.toothSurfaces)

      current.noteCount += 1

      if (surfaces.length === 0) {
        current.hasWholeTooth = true
      } else {
        current.surfaces = uniqueSurfaces([...current.surfaces, ...surfaces])
      }

      marks.set(row.toothFdi, current)
    }

    return { data: [...marks.values()] }
  } catch {
    return { error: "Não foi possível carregar o odontograma" }
  }
}
