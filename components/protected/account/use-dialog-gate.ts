"use client"

import { useState } from "react"

import { isSessionFresh } from "@/lib/auth/fresh-age"

type GateDialog = "form" | "reauth" | null

/**
 * Which dialog an account action shows: its form, or the reauth prompt when
 * the sign-in is too old. `generation` changes on every open, so a form
 * keyed by it always starts empty.
 */
export function useDialogGate(sessionCreatedAt?: Date) {
  const [dialog, setDialog] = useState<GateDialog>(null)
  const [generation, setGeneration] = useState(0)

  function open() {
    // Checked on open: the page may have stayed open past the fresh window.
    const fresh = !sessionCreatedAt || isSessionFresh(sessionCreatedAt)
    setGeneration((current) => current + 1)
    setDialog(fresh ? "form" : "reauth")
  }

  function close() {
    setDialog(null)
  }

  /** True (and swaps to the reauth prompt) when the sign-in aged out. */
  function expire() {
    if (!sessionCreatedAt || isSessionFresh(sessionCreatedAt)) return false

    setDialog("reauth")
    return true
  }

  return {
    formOpen: dialog === "form",
    reauthOpen: dialog === "reauth",
    generation,
    open,
    close,
    expire,
    setReauthOpen: (next: boolean) => setDialog(next ? "reauth" : null),
  }
}
