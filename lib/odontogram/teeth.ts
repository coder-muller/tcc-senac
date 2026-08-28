export const TOOTH_SURFACES = ["V", "L", "M", "D", "O"] as const

export type ToothSurface = (typeof TOOTH_SURFACES)[number]

export const PERMANENT_FDI = [
  "18",
  "17",
  "16",
  "15",
  "14",
  "13",
  "12",
  "11",
  "21",
  "22",
  "23",
  "24",
  "25",
  "26",
  "27",
  "28",
  "48",
  "47",
  "46",
  "45",
  "44",
  "43",
  "42",
  "41",
  "31",
  "32",
  "33",
  "34",
  "35",
  "36",
  "37",
  "38",
] as const

export const DECIDUOUS_FDI = [
  "55",
  "54",
  "53",
  "52",
  "51",
  "61",
  "62",
  "63",
  "64",
  "65",
  "85",
  "84",
  "83",
  "82",
  "81",
  "71",
  "72",
  "73",
  "74",
  "75",
] as const

export const FDI_TEETH = [...PERMANENT_FDI, ...DECIDUOUS_FDI] as const

export type FdiNumber = (typeof FDI_TEETH)[number]

export type ToothKind = "molar" | "premolar" | "canine" | "incisor"

export type ToothArch = "upper" | "lower"

export type ToothDentition = "permanent" | "deciduous"

const fdiSet = new Set<string>(FDI_TEETH)

export function isFdiNumber(value: string): value is FdiNumber {
  return fdiSet.has(value)
}

export function parseFdiNumber(
  value: string | null | undefined
): FdiNumber | null {
  if (!value) return null
  return isFdiNumber(value) ? value : null
}

const surfaceSet = new Set<string>(TOOTH_SURFACES)

export function isToothSurface(value: string): value is ToothSurface {
  return surfaceSet.has(value)
}

export function parseToothSurface(
  value: string | null | undefined
): ToothSurface | null {
  if (!value) return null
  return isToothSurface(value) ? value : null
}

export function parseToothSurfaces(value: unknown): ToothSurface[] {
  if (!Array.isArray(value)) return []

  return value.filter((item): item is ToothSurface => {
    return typeof item === "string" && isToothSurface(item)
  })
}

function quadrant(fdi: string) {
  return Number(fdi[0])
}

function position(fdi: string) {
  return Number(fdi[1])
}

export function toothArch(fdi: string): ToothArch {
  const quad = quadrant(fdi)
  return quad === 1 || quad === 2 || quad === 5 || quad === 6
    ? "upper"
    : "lower"
}

export function toothDentition(fdi: string): ToothDentition {
  const quad = quadrant(fdi)
  return quad >= 5 ? "deciduous" : "permanent"
}

export function toothKind(fdi: string): ToothKind {
  const pos = position(fdi)
  const deciduous = toothDentition(fdi) === "deciduous"

  if (pos <= 2) return "incisor"
  if (pos === 3) return "canine"
  if (deciduous) return "molar"
  if (pos <= 5) return "premolar"
  return "molar"
}

export function isAnteriorTooth(fdi: string) {
  return position(fdi) <= 3
}

export const DECIDUOUS_BY_PERMANENT: Partial<Record<FdiNumber, FdiNumber>> = {
  "15": "55",
  "14": "54",
  "13": "53",
  "12": "52",
  "11": "51",
  "21": "61",
  "22": "62",
  "23": "63",
  "24": "64",
  "25": "65",
  "45": "85",
  "44": "84",
  "43": "83",
  "42": "82",
  "41": "81",
  "31": "71",
  "32": "72",
  "33": "73",
  "34": "74",
  "35": "75",
}

export const PERMANENT_BY_DECIDUOUS: Partial<Record<FdiNumber, FdiNumber>> = {
  "55": "15",
  "54": "14",
  "53": "13",
  "52": "12",
  "51": "11",
  "61": "21",
  "62": "22",
  "63": "23",
  "64": "24",
  "65": "25",
  "85": "45",
  "84": "44",
  "83": "43",
  "82": "42",
  "81": "41",
  "71": "31",
  "72": "32",
  "73": "33",
  "74": "34",
  "75": "35",
}

export type OdontogramSlot = {
  permanentFdi: FdiNumber
  deciduousFdi?: FdiNumber
}

export const UPPER_SLOTS: OdontogramSlot[] = (
  [
    "18",
    "17",
    "16",
    "15",
    "14",
    "13",
    "12",
    "11",
    "21",
    "22",
    "23",
    "24",
    "25",
    "26",
    "27",
    "28",
  ] as const
).map((permanentFdi) => ({
  permanentFdi,
  deciduousFdi: DECIDUOUS_BY_PERMANENT[permanentFdi],
}))

export const LOWER_SLOTS: OdontogramSlot[] = (
  [
    "48",
    "47",
    "46",
    "45",
    "44",
    "43",
    "42",
    "41",
    "31",
    "32",
    "33",
    "34",
    "35",
    "36",
    "37",
    "38",
  ] as const
).map((permanentFdi) => ({
  permanentFdi,
  deciduousFdi: DECIDUOUS_BY_PERMANENT[permanentFdi],
}))

export const MIDLINE_AFTER_INDEX = 7
