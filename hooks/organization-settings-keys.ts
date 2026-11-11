/** Own module so callers outside the shell don't pull the events/realtime graph. */
export const organizationSettingsKeys = {
  organization: ["organization-settings", "organization"] as const,
  permissions: ["organization-settings", "permissions"] as const,
  features: ["organization-settings", "features"] as const,
}
