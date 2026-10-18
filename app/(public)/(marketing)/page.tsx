import type { Metadata } from "next"

import { ClosingSection } from "@/components/marketing/closing-section"
import { ConfirmationSection } from "@/components/marketing/confirmation-section"
import { DayRail } from "@/components/marketing/day-rail"
import { FeaturesSection } from "@/components/marketing/features-section"
import { FlowSection } from "@/components/marketing/flow-section"
import { LandingFooter } from "@/components/marketing/landing-footer"
import { LandingHeader } from "@/components/marketing/landing-header"
import { LandingHero } from "@/components/marketing/landing-hero"
import { ReportsSection } from "@/components/marketing/reports-section"
import { StructuredData } from "@/components/marketing/structured-data"
import { siteTitle } from "@/lib/site"

export const metadata: Metadata = {
  title: { absolute: siteTitle },
  alternates: { canonical: "/" },
}

export default function Page() {
  return (
    <>
      <StructuredData />
      <LandingHeader />
      <DayRail />
      <main className="flex min-h-svh flex-col overflow-x-clip">
        <LandingHero />
        <FlowSection />
        <ConfirmationSection />
        <FeaturesSection />
        <ReportsSection />
        <ClosingSection />
      </main>
      <LandingFooter />
    </>
  )
}
