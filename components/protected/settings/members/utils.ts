import { organizationRoleValues } from "@/server/organizations/organization-schema"

export const roleLabels: Record<string, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  member: "Membro",
}

export function getRoleLabel(role: string | null | undefined): string {
  if (!role) return roleLabels.member
  return roleLabels[role] ?? role
}

export const assignableRoles = organizationRoleValues.map((role) => ({
  value: role,
  label: roleLabels[role],
}))

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}
