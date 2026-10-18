import { siteDescription, siteName, siteUrl } from "@/lib/site"

/** Tells search engines the site's name, so results show "Moment", not the domain. */
export function StructuredData() {
  const url = siteUrl().href

  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: siteName,
        url,
        inLanguage: "pt-BR",
      },
      {
        "@type": "Organization",
        name: siteName,
        url,
        logo: new URL("/apple-icon.png", url).href,
      },
      {
        "@type": "SoftwareApplication",
        name: siteName,
        url,
        description: siteDescription,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        inLanguage: "pt-BR",
      },
    ],
  }

  return (
    <script
      type="application/ld+json"
      // JSON.stringify leaves "<" alone; escaping it keeps "</script>" out.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  )
}
