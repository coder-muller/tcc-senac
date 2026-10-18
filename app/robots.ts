import type { MetadataRoute } from "next"

import { siteUrl } from "@/lib/site"

// Reads BETTER_AUTH_URL at request time, not from the build placeholder.
export const dynamic = "force-dynamic"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/account",
        "/admin",
        "/calendar",
        "/customers",
        "/dashboard",
        "/finances",
        "/reports",
        "/settings",
      ],
    },
    sitemap: new URL("/sitemap.xml", siteUrl()).href,
  }
}
