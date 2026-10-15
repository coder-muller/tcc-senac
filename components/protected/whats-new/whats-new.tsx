"use client"

import { useEffect } from "react"

import { useSeenMark } from "@/hooks/use-seen-mark"
import { StepsDialog } from "@/components/protected/guide/steps-dialog"
import { WELCOME_GUIDE_KEY } from "@/components/protected/guide/welcome-guide"

import { CURRENT_RELEASE } from "./release"

export const WHATS_NEW_KEY = "moment:whats-new"

type WhatsNewDialogProps = {
  open: boolean
  onClose: () => void
}

export function WhatsNewDialog({ open, onClose }: WhatsNewDialogProps) {
  return (
    <StepsDialog
      steps={CURRENT_RELEASE.steps}
      label="Etapas das novidades"
      open={open}
      onClose={onClose}
    />
  )
}

/**
 * Shows the current release once per browser, on whatever page the person
 * lands. Skipping counts as seen, like the welcome guide.
 *
 * Someone who has not met the welcome guide yet is new, and nothing is new to
 * them: the release is marked seen quietly, so the two dialogs never stack.
 */
export function WhatsNew() {
  const { seen: guideSeen } = useSeenMark(WELCOME_GUIDE_KEY)
  const { seen, markSeen } = useSeenMark(WHATS_NEW_KEY, CURRENT_RELEASE.id)

  useEffect(() => {
    if (!guideSeen && !seen) markSeen()
  }, [guideSeen, seen, markSeen])

  return <WhatsNewDialog open={guideSeen && !seen} onClose={markSeen} />
}
