"use server"

import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { getSession } from "@/lib/auth/session"

export async function setActiveOrganization(input: {
  organizationId: string
}): Promise<{ data: { organizationId: string } } | { error: string }> {
  const session = await getSession()

  if (!session) {
    return { error: "Não autorizado" }
  }

  try {
    await auth.api.setActiveOrganization({
      body: { organizationId: input.organizationId },
      headers: await headers(),
    })

    return { data: { organizationId: input.organizationId } }
  } catch {
    return { error: "Não foi possível trocar de organização" }
  }
}
