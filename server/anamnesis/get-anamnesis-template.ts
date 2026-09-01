"use server"

import { requireAnamnesisAccess } from "./anamnesis-access"
import type { AnamnesisTemplate } from "./anamnesis-schema"
import { loadAnamnesisTemplate } from "./load-anamnesis-template"

export async function getAnamnesisTemplate(): Promise<
  { data: AnamnesisTemplate } | { error: string }
> {
  const context = await requireAnamnesisAccess(
    "anamnesisTemplate",
    "read",
    "Você não tem permissão para ver o modelo de anamnese"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const data = await loadAnamnesisTemplate(context.data.organizationId, {
    includeArchived: true,
  })

  return { data }
}
