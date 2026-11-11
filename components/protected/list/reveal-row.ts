const SAFE_TOP = 72
const SAFE_BOTTOM_DESKTOP = 24
// The floating dock covers the bottom of the phone viewport.
const SAFE_BOTTOM_MOBILE = 96

/**
 * Scrolls the row carrying `data-row-id` into view, only when it is outside
 * the safe area below the header and above the dock. Works for table rows and
 * `RowCollapse` items alike.
 */
export function revealRow(rowId: string) {
  const row = document.querySelector<HTMLElement>(
    `[data-row-id="${CSS.escape(rowId)}"]`
  )
  if (!row) return

  const rect = row.getBoundingClientRect()
  const bottomGap = window.matchMedia("(min-width: 768px)").matches
    ? SAFE_BOTTOM_DESKTOP
    : SAFE_BOTTOM_MOBILE

  if (rect.top >= SAFE_TOP && rect.bottom <= window.innerHeight - bottomGap) {
    return
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  row.style.scrollMarginTop = `${SAFE_TOP}px`
  row.style.scrollMarginBottom = `${bottomGap}px`
  row.scrollIntoView({
    block: "nearest",
    behavior: reduce ? "auto" : "smooth",
  })
}
