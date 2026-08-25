import { organizationRoles } from "@/lib/auth/permissions"

export type PermissionRequest = Parameters<
  (typeof organizationRoles)["owner"]["authorize"]
>[0]

/** Roles can be comma-separated (better-auth allows multiple roles per member). */
export function roleParts(role: string): string[] {
  return role
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
}

export function hasOwnerRole(role: string): boolean {
  return roleParts(role).includes("owner")
}

export function isPlatformAdmin(user: { role?: string | null }): boolean {
  return user.role === "admin"
}

export function roleCan(role: string, permissions: PermissionRequest): boolean {
  return roleParts(role).some((value) => {
    const roleDefinition =
      organizationRoles[value as keyof typeof organizationRoles]

    return roleDefinition?.authorize(permissions).success ?? false
  })
}
