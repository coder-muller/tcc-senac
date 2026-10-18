"use client"

import { useState } from "react"

import { useIsMobile } from "@/hooks/use-mobile"
import { useSeenMark } from "@/hooks/use-seen-mark"

import { guideChapters, type GuideChapter } from "./guide-chapters"
import { GuideDesktop } from "./guide-desktop"
import { GuideStories } from "./guide-stories"

export const WELCOME_GUIDE_KEY = "moment:welcome-guide"

type Direction = "forward" | "back"

export type GuideViewProps = {
  open: boolean
  onClose: () => void
  chapters: GuideChapter[]
  index: number
  /** Forward slides the stage in from the right, back from the left. */
  direction: Direction
  goTo: (next: number) => void
  /** Continues, or closes the guide from its last chapter. */
  goNext: () => void
}

type GuideDialogProps = {
  open: boolean
  onClose: () => void
}

/**
 * The guide, told the way the screen in hand is used: a dialog with an index
 * on a computer, a full-screen story on a phone. The place is kept by chapter
 * rather than by position, so turning a tablet across the breakpoint lands on
 * the same chapter in the other telling, or on the first one if it has no
 * twin there.
 */
export function GuideDialog({ open, onClose }: GuideDialogProps) {
  const isMobile = useIsMobile()
  const chapters = guideChapters(isMobile ? "mobile" : "desktop")
  const [place, setPlace] = useState<{ key: string; direction: Direction }>({
    key: chapters[0].key,
    direction: "forward",
  })

  const found = chapters.findIndex((chapter) => chapter.key === place.key)
  const index = Math.max(found, 0)

  function goTo(next: number) {
    if (next < 0 || next >= chapters.length || next === index) return

    setPlace({
      key: chapters[next].key,
      direction: next > index ? "forward" : "back",
    })
  }

  function goNext() {
    if (index === chapters.length - 1) {
      onClose()
      return
    }

    goTo(index + 1)
  }

  const View = isMobile ? GuideStories : GuideDesktop

  return (
    <View
      open={open}
      onClose={onClose}
      chapters={chapters}
      index={index}
      direction={place.direction}
      goTo={goTo}
      goNext={goNext}
    />
  )
}

/** How many chapters the guide has on this screen, for the account card. */
export function useGuideLength() {
  const isMobile = useIsMobile()

  return guideChapters(isMobile ? "mobile" : "desktop").length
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
