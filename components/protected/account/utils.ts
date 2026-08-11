export type ParsedUserAgent = {
  browser: string
  os: string
  isMobile: boolean
}

export function formatIpAddress(ipAddress: string | null): string | null {
  if (!ipAddress) return null

  const normalized = ipAddress.trim()
  const isLocal =
    normalized === "::1" ||
    normalized === "127.0.0.1" ||
    /^[0:]+$/.test(normalized)

  return isLocal ? null : normalized
}

export function parseUserAgent(userAgent: string | null): ParsedUserAgent {
  if (!userAgent) {
    return { browser: "Dispositivo desconhecido", os: "", isMobile: false }
  }

  const ua = userAgent.toLowerCase()

  let browser = "Navegador desconhecido"
  if (ua.includes("edg/")) browser = "Edge"
  else if (ua.includes("opr/") || ua.includes("opera")) browser = "Opera"
  else if (ua.includes("chrome")) browser = "Chrome"
  else if (ua.includes("firefox")) browser = "Firefox"
  else if (ua.includes("safari")) browser = "Safari"

  let os = ""
  if (ua.includes("iphone") || ua.includes("ipad")) os = "iOS"
  else if (ua.includes("android")) os = "Android"
  else if (ua.includes("mac os")) os = "macOS"
  else if (ua.includes("windows")) os = "Windows"
  else if (ua.includes("linux")) os = "Linux"

  const isMobile =
    ua.includes("mobile") || ua.includes("iphone") || ua.includes("android")

  return { browser, os, isMobile }
}
