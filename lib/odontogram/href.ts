export function customerOdontogramHref(
  customerId: string,
  toothFdi: string,
  surface?: string | null
) {
  const params = new URLSearchParams({
    tab: "odontogram",
    tooth: toothFdi,
  })

  if (surface) {
    params.set("face", surface)
  }

  return `/customers/${customerId}?${params.toString()}`
}
