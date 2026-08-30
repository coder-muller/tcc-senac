import { roleCan } from "@/lib/auth/role-can"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

export async function requireOrganizationImportAccess() {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return context
  }

  const { role } = context.data.member
  const canImport =
    roleCan(role, { organization: ["update"] }) &&
    roleCan(role, { customer: ["create"] }) &&
    roleCan(role, { event: ["create"] }) &&
    roleCan(role, { transaction: ["create"] })

  if (!canImport) {
    return { error: "Você não tem permissão para importar dados" }
  }

  return context
}
