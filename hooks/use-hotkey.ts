"use client"

import { useEffect, useRef } from "react"

type UseHotkeyOptions = {
  key: string
  handler: (event: KeyboardEvent) => void
  enabled?: boolean
  mod?: boolean
  shift?: boolean
  ignoreWhenTyping?: boolean
}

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

export function useHotkey({
  key,
  handler,
  enabled = true,
  mod = false,
  shift = false,
  ignoreWhenTyping = true,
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
  }, [enabled, ignoreWhenTyping, key, mod, shift])
}
