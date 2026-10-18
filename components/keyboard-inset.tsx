"use client"

import { useEffect } from "react"

// Anything shorter is the browser's own toolbar settling, not a keyboard.
const MIN_KEYBOARD_HEIGHT = 120

// How long the keyboard gets to prove a guess right before the real
// measurement wins; a little over its own animation.
const SETTLE_MS = 700

// When what rose has finished moving, so the focused field can be found.
const RISE_MS = 320

const NON_TEXT_INPUTS = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
])

function opensKeyboard(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true

  if (target instanceof HTMLTextAreaElement) {
    return !target.readOnly && !target.disabled
  }

  if (target instanceof HTMLInputElement) {
    return (
      !NON_TEXT_INPUTS.has(target.type) &&
      !target.readOnly &&
      !target.disabled &&
      target.inputMode !== "none"
    )
  }

  return false
}

function keyboardHeightKey() {
  return `moment:keyboard-height:${document.documentElement.clientWidth}`
}

// The keyboard is as tall as it was last time on a screen this wide, so that
// is remembered across visits and rotations. A blocked storage only costs the
// guess.
function readKnownHeight() {
  try {
    return Number(window.localStorage.getItem(keyboardHeightKey())) || 0
  } catch {
    return 0
  }
}

function writeKnownHeight(height: number) {
  try {
    window.localStorage.setItem(keyboardHeightKey(), String(height))
  } catch {
    // Nothing to remember it in.
  }
}

/**
 * iOS lays the keyboard over the page without shrinking it, so whatever is
 * fixed to the bottom ends up behind it. The visual viewport knows how much of
 * the screen is left, and its gap to the layout viewport is published as
 * `--keyboard-inset` for the sheets to rise by, and `--visual-viewport-height`
 * for them to fit in.
 *
 * The viewport only reports the keyboard once it has finished moving, so
 * waiting for it leaves a sheet chasing the keyboard. Instead the keyboard is
 * expected the moment a field takes or loses focus, at the height it had
 * before, and the real measurement corrects the guess when it lands.
 */
export function KeyboardInset() {
  useEffect(() => {
    const viewport = window.visualViewport

    if (!viewport) return

    const visual = viewport
    const root = document.documentElement

    let frame = 0
    let applied = 0
    let known = readKnownHeight()
    let expected: "open" | "closed" | null = null
    let settleTimer = 0
    let scrollTimer = 0

    function measure() {
      // A pinch zoom shrinks the visual viewport too, and is not a keyboard.
      if (visual.scale > 1.01) return 0

      const gap = root.clientHeight - visual.height - visual.offsetTop

      return gap > MIN_KEYBOARD_HEIGHT ? Math.round(gap) : 0
    }

    function apply(inset: number, visibleHeight: number) {
      if (inset > 0) {
        root.style.setProperty("--keyboard-inset", `${inset}px`)
        root.style.setProperty(
          "--visual-viewport-height",
          `${Math.round(visibleHeight)}px`
        )
        root.dataset.keyboard = "open"
      } else {
        root.style.removeProperty("--keyboard-inset")
        root.style.removeProperty("--visual-viewport-height")
        delete root.dataset.keyboard
      }

      const opened = applied === 0 && inset > 0

      applied = inset

      // What rose may have covered the field being typed in, so once it has
      // finished moving the field is brought back into view.
      if (opened) {
        window.clearTimeout(scrollTimer)
        scrollTimer = window.setTimeout(() => {
          const active = document.activeElement

          if (active instanceof HTMLElement && active !== document.body) {
            active.scrollIntoView({ block: "nearest" })
          }
        }, RISE_MS)
      }
    }

    function sync() {
      frame = 0

      const inset = measure()

      // The keyboard itself, not the gap left once iOS has panned the page to
      // the field: the guess is made before any panning.
      const keyboard = Math.round(root.clientHeight - visual.height)

      if (inset > 0 && keyboard !== known) {
        known = keyboard
        writeKnownHeight(keyboard)
      }

      // While a guess is being proven the viewport still shows the keyboard
      // as it was, so the guess is not taken back.
      if (expected === "open" && inset === 0) return
      if (expected === "closed" && inset > 0) return

      expected = null
      window.clearTimeout(settleTimer)
      apply(inset, visual.height)
    }

    function schedule() {
      if (frame) return
      frame = requestAnimationFrame(sync)
    }

    // If the keyboard never showed up, or never left, the viewport has the
    // last word.
    function expect(next: "open" | "closed") {
      expected = next
      window.clearTimeout(settleTimer)
      settleTimer = window.setTimeout(() => {
        expected = null
        schedule()
      }, SETTLE_MS)
    }

    function handleFocusIn(event: FocusEvent) {
      // Nothing to go on until one keyboard has been seen on this screen, and
      // moving between fields keeps the one already up.
      if (!known || applied > 0 || !opensKeyboard(event.target)) return

      expect("open")
      apply(known, root.clientHeight - known)
    }

    function handleFocusOut(event: FocusEvent) {
      if (applied === 0 || !opensKeyboard(event.target)) return
      if (opensKeyboard(event.relatedTarget)) return

      expect("closed")
      apply(0, 0)
    }

    visual.addEventListener("resize", schedule)
    visual.addEventListener("scroll", schedule)
    document.addEventListener("focusin", handleFocusIn)
    document.addEventListener("focusout", handleFocusOut)
    sync()

    return () => {
      visual.removeEventListener("resize", schedule)
      visual.removeEventListener("scroll", schedule)
      document.removeEventListener("focusin", handleFocusIn)
      document.removeEventListener("focusout", handleFocusOut)
      window.clearTimeout(settleTimer)
      window.clearTimeout(scrollTimer)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return null
}
