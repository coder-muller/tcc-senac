export const DICEBEAR_LOGO_PREFIX = "https://api.dicebear.com/10.x/"

const DICEBEAR_STYLES = ["squircles", "glass", "waves", "blobs"] as const

export function createDefaultOrganizationLogo() {
  const style =
    DICEBEAR_STYLES[Math.floor(Math.random() * DICEBEAR_STYLES.length)] ??
    "squircles"

  return `${DICEBEAR_LOGO_PREFIX}${style}/svg?seed=${crypto.randomUUID()}`
}
