"use client"

import { useState } from "react"

import { StepDots } from "@/components/protected/guide/steps-dialog"
import { CURRENT_RELEASE } from "@/components/protected/whats-new/release"
import { WhatsNewDialog } from "@/components/protected/whats-new/whats-new"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

/** The way back to the latest release notes, once they were skipped. */
export function WhatsNewCard() {
  const [isOpen, setIsOpen] = useState(false)
  // A fresh key per run, so the notes always reopen on the first step.
  const [run, setRun] = useState(0)

  function openNotes() {
    setRun((current) => current + 1)
    setIsOpen(true)
  }

  return (
    <Card>
      <CardContent className="gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-3">
          <div aria-hidden>
            <StepDots steps={CURRENT_RELEASE.steps} current={0} label="" />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="font-medium">{CURRENT_RELEASE.steps[0].title}</p>
            <p className="text-sm text-pretty text-muted-foreground">
              {CURRENT_RELEASE.name}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          className="shrink-0"
          onClick={openNotes}
        >
          Ver novidades
        </Button>
      </CardContent>

      <WhatsNewDialog
        key={run}
        open={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </Card>
  )
}
