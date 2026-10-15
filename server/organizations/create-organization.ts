"use server"

import { headers } from "next/headers"
import { isAPIError } from "better-auth/api"

import { auth } from "@/lib/auth/server"
import { getSession } from "@/lib/auth/session"

import { insertDefaultCategories } from "@/server/categories/insert-default-categories"
import { getUserVerification } from "@/server/verification/get-organization-access"
import { releaseTrial } from "@/server/verification/start-trial"

import { createDefaultOrganizationLogo } from "@/lib/organizations/default-organization-logo"
import { generateUniqueSlug } from "./generate-slug"
import { insertDefaultOrganizationSettings } from "./insert-default-organization-settings"
import {
  createOrganizationSchema,
  type CreateOrganizationInput,
  type OrganizationSummary,
} from "./organization-schema"

export async function createOrganization(
  input: CreateOrganizationInput
): Promise<{ data: OrganizationSummary } | { error: string }> {
  const result = createOrganizationSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await getSession()

  if (!session) {
    return { error: "Não autorizado" }
  }

  // The organization plugin claims the trial; knowing it was free before lets
  // a failed create hand it back.
  const verification = await getUserVerification(session.user.id)
  const mayClaimTrial =
    !verification?.verifiedAt && !verification?.trialStartedAt

  const name = result.data.name
  const slug = await generateUniqueSlug(name)
  const requestHeaders = await headers()

  try {
    const organization = await auth.api.createOrganization({
      body: { name, slug, logo: createDefaultOrganizationLogo() },
      headers: requestHeaders,
    })

    if (!organization) {
      return { error: "Não foi possível criar a empresa" }
    }

    await insertDefaultOrganizationSettings(organization.id)

    try {
      await insertDefaultCategories(organization.id)
    } catch {
      // Org exists; default categories can be added later in settings.
    }

    try {
      await auth.api.setActiveOrganization({
        body: { organizationId: organization.id },
        headers: requestHeaders,
      })
    } catch {
      // Org exists; protected layout repairs activeOrganizationId on refresh.
    }

    return {
      data: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
        logo: organization.logo ?? null,
      },
    }
  } catch (error) {
    // A refused claim means another request holds the trial; leave it there.
    if (isAPIError(error) && error.status === "FORBIDDEN") {
      return {
        error: error.body?.message ?? "Não foi possível criar a empresa",
      }
    }

    if (mayClaimTrial) {
      await releaseTrial(session.user.id).catch(() => {})
    }

    return { error: "Não foi possível criar a empresa" }
  }
}
