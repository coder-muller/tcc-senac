"use server"

import { createDefaultOrganizationLogo } from "@/lib/organizations/default-organization-logo"

import { commitAvatar, resolveAvatarOwner } from "./avatar-owner"

export async function randomizeOrganizationLogo(): Promise<
  { data: { logo: string } } | { error: string }
> {
  const owner = await resolveAvatarOwner("organization")

  if ("error" in owner) {
    return { error: owner.error }
  }

  const logo = createDefaultOrganizationLogo()

  try {
    const saved = await commitAvatar(owner.data, logo)

    if ("error" in saved) {
      return { error: saved.error }
    }

    return { data: { logo } }
  } catch {
    return { error: "Não foi possível trocar o logo. Tente novamente." }
  }
}
