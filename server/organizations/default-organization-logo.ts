const DICEBEAR_STYLES = ["squircles", "glass", "waves", "blobs"] as const

export function createDefaultOrganizationLogo() {
  const style =
    DICEBEAR_STYLES[Math.floor(Math.random() * DICEBEAR_STYLES.length)] ??
    "squircles"

  return `https://api.dicebear.com/10.x/${style}/svg?seed=${crypto.randomUUID()}`
}
