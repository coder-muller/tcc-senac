import { Geist_Mono } from "next/font/google"
import localFont from "next/font/local"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { siteDescription, siteName, siteTitle, siteUrl } from "@/lib/site"
import { cn } from "@/lib/utils"
import type { Metadata } from "next"

// Cal Sans UI, Cal.com's open UI face (OFL, app/fonts/OFL.txt). Not on Google
// Fonts, so it ships from here; one variable file covers weights 300-700.
const fontSans = localFont({
  src: "./fonts/CalSansUI-Variable.woff2",
  weight: "300 700",
  variable: "--font-sans",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export function generateMetadata(): Metadata {
  return {
    metadataBase: siteUrl(),
    title: { default: siteName, template: `%s · ${siteName}` },
    description: siteDescription,
    applicationName: siteName,
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName,
      title: siteTitle,
      description: siteDescription,
    },
    twitter: { card: "summary_large_image" },
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        fontSans.variable
      )}
    >
      <body>
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
