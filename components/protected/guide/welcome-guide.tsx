"use client"

import { useSeenMark } from "@/hooks/use-seen-mark"

import { GUIDE_STEPS } from "./guide-steps"
import { StepDots, StepsDialog } from "./steps-dialog"

export const WELCOME_GUIDE_KEY = "moment:welcome-guide"

export function GuideDots({ current }: { current: number }) {
  return (
    <StepDots steps={GUIDE_STEPS} current={current} label="Etapas do guia" />
  )
}

type GuideDialogProps = {
  open: boolean
  onClose: () => void
}

/** The guide itself, told in eight cards. */
export function GuideDialog({ open, onClose }: GuideDialogProps) {
  return (
    <StepsDialog
      steps={GUIDE_STEPS}
      label="Etapas do guia"
      open={open}
      onClose={onClose}
    />
  )
}

/**
 * The first run of the app. It is opt-out on purpose: skipping is one click
 * away and the escape key counts as skipping, because a guide that gets in the
 * way twice is a guide nobody reads once.
 */
export function WelcomeGuide() {
  const { seen, markSeen } = useSeenMark(WELCOME_GUIDE_KEY)

  return <GuideDialog open={!seen} onClose={markSeen} />
}
