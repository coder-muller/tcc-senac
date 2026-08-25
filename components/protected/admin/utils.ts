export function getPlatformRoleLabel(role: string | null | undefined) {
  return role === "admin" ? "Admin" : "Usuário"
}
