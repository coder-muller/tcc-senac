"use client"

import { useMemo, useState, type KeyboardEvent } from "react"
import { toast } from "sonner"

import { getHistoryDateBounds } from "@/lib/customers/history"
import { toDateValue } from "@/lib/formatters"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { DatePickerInput } from "@/components/ui/date-picker-input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"

type CustomerHistoryComposerProps = {
  onCreate: (input: {
    description: string
    occurredOn: string
  }) => Promise<unknown>
  isSubmitting: boolean
}

export function CustomerHistoryComposer({
  onCreate,
  isSubmitting,
}: CustomerHistoryComposerProps) {
  const { today, startMonth, endMonth } = useMemo(
    () => getHistoryDateBounds(),
    []
  )
  const [description, setDescription] = useState("")
  const [occurredOn, setOccurredOn] = useState(() => toDateValue(today))

  const trimmed = description.trim()
  const canSubmit = trimmed.length > 0 && occurredOn.length > 0 && !isSubmitting

  async function handleSubmit() {
    if (!canSubmit) return

    try {
      await onCreate({ description: trimmed, occurredOn })
      setDescription("")
      setOccurredOn(toDateValue(today))
      toast.success("Registro adicionado")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível adicionar o registro"
      )
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || (!event.metaKey && !event.ctrlKey)) return

    event.preventDefault()
    void handleSubmit()
  }

  return (
    <Card className="gap-0 py-0">
      <CardContent className="px-4 pt-4 pb-2">
        <Textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="O que aconteceu com este cliente?"
          aria-label="O que aconteceu com este cliente?"
          maxLength={2000}
          disabled={isSubmitting}
          className="min-h-[72px] resize-none border-0 bg-transparent p-0 shadow-none focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent"
        />
      </CardContent>
      <CardFooter className="flex flex-wrap items-center justify-between gap-2 px-4 pt-1 pb-3">
        <DatePickerInput
          value={occurredOn}
          onChange={setOccurredOn}
          toDate={today}
          startMonth={startMonth}
          endMonth={endMonth}
          disabled={isSubmitting}
          aria-label="Data do fato"
          className="w-[10.5rem]"
        />
        <Button
          type="button"
          disabled={!canSubmit}
          onClick={() => void handleSubmit()}
          aria-label="Adicionar ao histórico"
          className="duration-[160ms] ease-out active:scale-[0.97]"
        >
          {isSubmitting ? <Spinner /> : null}
          {isSubmitting ? (
            "Adicionando..."
          ) : (
            <>
              <span className="sm:hidden">Adicionar</span>
              <span className="hidden sm:inline">Adicionar ao histórico</span>
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  )
}
