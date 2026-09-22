"use client"

import { useState } from "react"
import { SparklesIcon } from "lucide-react"

import { GuideDialog } from "@/components/protected/guide/welcome-guide"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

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

  function openGuide() {
    setRun((current) => current + 1)
    setIsOpen(true)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Guia de boas-vindas</CardTitle>
        <CardDescription>
          Reveja em oito passos o que dá para fazer no Moment.
        </CardDescription>
        <CardAction>
          <Button type="button" variant="outline" onClick={openGuide}>
            <SparklesIcon data-icon="inline-start" />
            Rever guia
          </Button>
        </CardAction>
      </CardHeader>

      <GuideDialog key={run} open={isOpen} onClose={() => setIsOpen(false)} />
    </Card>
  )
}
