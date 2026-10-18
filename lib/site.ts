import { env } from "@/lib/env"

export const siteName = "Moment"

export const siteTitle = "Moment. Seu negócio cabe em um calendário."

export const siteDescription =
  "Agenda, clientes e finanças no mesmo lugar. Marque o horário, confirme pelo WhatsApp e veja o mês fechar em Relatórios."

/** The public origin; auth and the site share one domain. */
export function siteUrl() {
  return new URL(env.BETTER_AUTH_URL)
}
