import { APIError } from "better-auth/api"

import {
  getOrganizationAccess,
  getUserVerification,
} from "./get-organization-access"
import { startTrial } from "./start-trial"

/**
 * Runs inside better-auth's organization plugin, so the trial rules hold for
 * the server actions and for the native `/api/auth` routes alike.
 */
export async function claimOrganizationCreation(userId: string) {
  const verification = await getUserVerification(userId)

  if (verification?.verifiedAt) {
    return
  }

  if (!(await startTrial(userId))) {
    throw new APIError("FORBIDDEN", {
      message:
        "Sua conta ainda não foi verificada. Fale com o suporte para criar outras empresas",
    })
  }
}

export async function assertCanInvite(organizationId: string) {
  const access = await getOrganizationAccess(organizationId)

  if (access.status !== "verified") {
    throw new APIError("FORBIDDEN", {
      message:
        "Convidar membros fica disponível depois que sua conta for verificada",
    })
  }
}
