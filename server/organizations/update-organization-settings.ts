"use server"

import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { organizationSettings } from "@/lib/db/schema"

import { getActiveMemberContext } from "./get-active-member"
import {
  updateOrganizationSettingsSchema,
  type OrganizationSettingsDetails,
  type UpdateOrganizationSettingsInput,
} from "./organization-schema"

export async function updateOrganizationSettings(
  input: UpdateOrganizationSettingsInput
): Promise<{ data: OrganizationSettingsDetails } | { error: string }> {
  const result = updateOrganizationSettingsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const hasPermission = await auth.api.hasPermission({
    headers: await headers(),
    body: {
      organizationId: context.data.organizationId,
      permissions: { organization: ["update"] },
    },
  })

  if (!hasPermission.success) {
    return { error: "Você não tem permissão para atualizar a organização" }
  }

  const now = new Date()
  const waitingEnabled = result.data.waitingEnabled

  const [settings] = await db
    .insert(organizationSettings)
    .values({
      organizationId: context.data.organizationId,
      waitingEnabled,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: organizationSettings.organizationId,
      set: {
        waitingEnabled,
        updatedAt: now,
      },
    })
    .returning({
      waitingEnabled: organizationSettings.waitingEnabled,
    })

  if (!settings) {
    return { error: "Não foi possível atualizar as configurações" }
  }

  return { data: settings }
}
