/** The sections a visitor can jump to. Each id is a `<section id>` on the page. */
export const landingSections = [
  { id: "como-funciona", label: "Como funciona" },
  { id: "confirmacoes", label: "Confirmações" },
  { id: "recursos", label: "Recursos" },
  { id: "financas", label: "Finanças" },
] as const

export type LandingSectionId = (typeof landingSections)[number]["id"]

/**
 * Anchors scroll by hand so the fixed header is accounted for and reduced
 * motion gets an instant jump instead of a smooth one.
 */
export function scrollToSection(id: string, reduceMotion: boolean) {
  const target = document.getElementById(id)

  if (!target) {
    return
  }

  target.scrollIntoView({
    behavior: reduceMotion ? "auto" : "smooth",
    block: "start",
  })
  window.history.replaceState(null, "", `#${id}`)
}
