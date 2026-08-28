import {
  isAnteriorTooth,
  toothDentition,
  type FdiNumber,
  type ToothSurface,
} from "./teeth"

export const surfaceLabels: Record<ToothSurface, string> = {
  V: "Vestibular",
  L: "Lingual",
  M: "Mesial",
  D: "Distal",
  O: "Oclusal",
}

export function surfaceLabel(surface: ToothSurface, fdi?: string) {
  if (surface === "O" && fdi && isAnteriorTooth(fdi)) {
    return "Incisal"
  }

  return surfaceLabels[surface]
}

export function surfaceShortLabel(surface: ToothSurface, fdi?: string) {
  if (surface === "O" && fdi && isAnteriorTooth(fdi)) {
    return "I"
  }

  return surface
}

export function formatToothLabel(fdi: string) {
  if (toothDentition(fdi) === "deciduous") {
    return `Dente ${fdi} (decíduo)`
  }

  return `Dente ${fdi}`
}

export function formatSurfacesLabel(surfaces: ToothSurface[], fdi?: string) {
  if (surfaces.length === 0) return null

  return surfaces.map((surface) => surfaceLabel(surface, fdi)).join(", ")
}

export function formatOdontogramTarget(
  fdi: string,
  surfaces: ToothSurface[] = []
) {
  const tooth = formatToothLabel(fdi)
  const faces = formatSurfacesLabel(surfaces, fdi)

  return faces ? `${tooth} · ${faces}` : tooth
}

export function uniqueSurfaces(surfaces: ToothSurface[]) {
  const seen = new Set<ToothSurface>()
  const result: ToothSurface[] = []

  for (const surface of surfaces) {
    if (seen.has(surface)) continue
    seen.add(surface)
    result.push(surface)
  }

  return result
}

export type OdontogramSelection = {
  toothFdi: FdiNumber
  surface: ToothSurface | null
}

export function formatOdontogramSelection(selection: OdontogramSelection) {
  return formatOdontogramTarget(
    selection.toothFdi,
    selection.surface ? [selection.surface] : []
  )
}
