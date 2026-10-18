"use client"

import { useState } from "react"

import {
  GuideDialog,
  useGuideLength,
} from "@/components/protected/guide/welcome-guide"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

/**
 * The guide only ever shows itself once per browser, so this is the way back
 * to it. It lives under the account and not under the organization because
 * what the guide teaches is the app, and who has already seen it is a person,
 * not a company.
 */
export function WelcomeGuideCard() {
  const [isOpen, setIsOpen] = useState(false)
  /**
   * A fresh key per run, so the guide always reopens on the first step —
   * remounting on the way in rather than resetting on the way out keeps the
   * closing animation from flashing step one.
   */
  const [run, setRun] = useState(0)
  const length = useGuideLength()

  function openGuide() {
    setRun((current) => current + 1)
    setIsOpen(true)
  }

  return (
    <Card>
      <CardContent className="gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-3">
          {/* The guide's own progress segments, so the card reads as it. */}
          <div aria-hidden className="flex w-40 gap-1">
            {Array.from({ length }).map((_, index) => (
              <span
                key={index}
                className={cn(
                  "h-[3px] flex-1 rounded-full",
                  index === 0 ? "bg-foreground" : "bg-foreground/12"
                )}
              />
            ))}
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="font-medium">Bem-vindo ao Moment</p>
            <p className="text-sm text-pretty text-muted-foreground">
              {length} capítulos, do menu aos relatórios, com o app em ação.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          className="shrink-0"
          onClick={openGuide}
        >
          Rever guia
        </Button>
      </CardContent>

      <GuideDialog key={run} open={isOpen} onClose={() => setIsOpen(false)} />
    </Card>
  )
}
