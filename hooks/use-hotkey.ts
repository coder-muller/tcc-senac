"use client"

import { useEffect, useRef } from "react"

type UseHotkeyOptions = {
  key: string
  handler: (event: KeyboardEvent) => void
  enabled?: boolean
  mod?: boolean
  shift?: boolean
  ignoreWhenTyping?: boolean
  ignoreWhenOverlay?: boolean
}

const overlaySelector = [
  '[data-slot="dialog-content"]',
  '[data-slot="alert-dialog-content"]',
  '[data-slot="dropdown-menu-content"]',
  '[data-slot="context-menu-content"]',
  '[data-slot="context-menu-sub-content"]',
  '[data-slot="popover-content"]',
  '[data-slot="select-content"]',
  '[data-slot="sheet-content"]',
  '[data-slot="drawer-popup"]',
  '[role="dialog"]',
  '[role="alertdialog"]',
].join(",")

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  if (target.isContentEditable) {
    return true
  }

  const tag = target.tagName

  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true
  }

  return Boolean(target.closest("[contenteditable=true]"))
}

function isInsideOverlay(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest(overlaySelector))
}

export function useHotkey({
  key,
  handler,
  enabled = true,
  mod = false,
  shift = false,
  ignoreWhenTyping = true,
  ignoreWhenOverlay = true,
}: UseHotkeyOptions) {
  const handlerRef = useRef(handler)

  useEffect(() => {
    handlerRef.current = handler
  }, [handler])

  useEffect(() => {
    if (!enabled) {
      return
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing) {
        return
      }

      if (ignoreWhenTyping && isTypingTarget(event.target)) {
        return
      }

      if (ignoreWhenOverlay && isInsideOverlay(event.target)) {
        return
      }

      if (event.key.toLowerCase() !== key.toLowerCase()) {
        return
      }

      const hasMod = event.metaKey || event.ctrlKey

      if (hasMod !== mod || event.shiftKey !== shift || event.altKey) {
        return
      }

      event.preventDefault()
      handlerRef.current(event)
    }

    window.addEventListener("keydown", onKeyDown)

    return () => window.removeEventListener("keydown", onKeyDown)
  }, [enabled, ignoreWhenOverlay, ignoreWhenTyping, key, mod, shift])
}
