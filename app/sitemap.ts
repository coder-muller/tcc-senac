import type { MetadataRoute } from "next"

import { siteUrl } from "@/lib/site"

// Reads BETTER_AUTH_URL at request time, not from the build placeholder.
export const dynamic = "force-dynamic"

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteUrl()

  return [
    {
      url: new URL("/", origin).href,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: new URL("/sign-in", origin).href,
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: new URL("/sign-up", origin).href,
      changeFrequency: "yearly",
      priority: 0.5,
    },
  ]
}
