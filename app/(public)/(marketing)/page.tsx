import type { Metadata } from "next"

import { ClosingSection } from "@/components/marketing/closing-section"
import { ConfirmationSection } from "@/components/marketing/confirmation-section"
import { FeaturesSection } from "@/components/marketing/features-section"
import { FlowSection } from "@/components/marketing/flow-section"
import { LandingFooter } from "@/components/marketing/landing-footer"
import { LandingHeader } from "@/components/marketing/landing-header"
import { LandingHero } from "@/components/marketing/landing-hero"
import { ReportsSection } from "@/components/marketing/reports-section"

export const metadata: Metadata = {
  title: "Moment. Seu negócio cabe em um calendário.",
  description:
    "Agenda, clientes e finanças no mesmo lugar. Marque o horário, confirme pelo WhatsApp e veja o mês fechar em Relatórios.",
}

export default function Page() {
  return (
    <>
      <LandingHeader />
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
