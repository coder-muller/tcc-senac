import { createAccessControl } from "better-auth/plugins/access"

export const statement = {
  organization: ["update", "delete"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
  customer: ["create", "read", "update", "delete"],
  event: ["create", "read", "update", "delete"],
  transaction: ["create", "read", "update", "delete"],
  category: ["create", "read", "update", "delete"],
  anamnesis: ["read", "update"],
  anamnesisTemplate: ["read", "update"],
  audit: ["read"],
  report: ["read"],
} as const

export const ac = createAccessControl(statement)

export const owner = ac.newRole({
  organization: ["update", "delete"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
  customer: ["create", "read", "update", "delete"],
  event: ["create", "read", "update", "delete"],
  transaction: ["create", "read", "update", "delete"],
  category: ["create", "read", "update", "delete"],
  anamnesis: ["read", "update"],
  anamnesisTemplate: ["read", "update"],
  audit: ["read"],
  report: ["read"],
})

export const admin = ac.newRole({
  organization: ["update"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
  customer: ["create", "read", "update", "delete"],
  event: ["create", "read", "update", "delete"],
  transaction: ["create", "read", "update", "delete"],
  category: ["create", "read", "update", "delete"],
  anamnesis: ["read", "update"],
  anamnesisTemplate: ["read", "update"],
  audit: ["read"],
  report: ["read"],
})

export const member = ac.newRole({
  organization: [],
  member: [],
  invitation: [],
  customer: ["create", "read", "update"],
  event: ["create", "read", "update"],
  category: ["read"],
  anamnesis: ["read", "update"],
  anamnesisTemplate: ["read"],
})

export const organizationRoles = { owner, admin, member }

export type OrganizationRole = keyof typeof organizationRoles
