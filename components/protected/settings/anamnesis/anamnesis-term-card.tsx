"use client"

import { useState } from "react"
import { CheckIcon } from "lucide-react"
import { toast } from "sonner"

import {
  ANAMNESIS_TERM_TEXT_MAX,
  type AnamnesisTerm,
} from "@/server/anamnesis/anamnesis-schema"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldContent, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

type AnamnesisTermCardProps = {
  term: AnamnesisTerm
  canManage: boolean
  isSaving: boolean
  onSave: (term: AnamnesisTerm) => Promise<void>
}

export function AnamnesisTermCard({
  term,
  canManage,
  isSaving,
  onSave,
}: AnamnesisTermCardProps) {
  const [draft, setDraft] = useState(term)
  const [baseline, setBaseline] = useState(term)

  if (
    baseline.termEnabled !== term.termEnabled ||
    baseline.termText !== term.termText ||
    baseline.city !== term.city
  ) {
    setBaseline(term)
    setDraft(term)
  }

  const isDirty =
    draft.termEnabled !== term.termEnabled ||
    draft.termText !== term.termText ||
    draft.city !== term.city

  async function handleSave() {
    try {
      await onSave(draft)
      toast.success("Termo atualizado")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar o termo"
      )
    }
  }

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-(--card-spacing)">
        <CardTitle>Termo de responsabilidade</CardTitle>
        <CardDescription>
          Sai apenas na ficha impressa, acima da linha de assinatura.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5 py-(--card-spacing)">
        <div className="flex items-center justify-between gap-6">
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">
              Incluir na impressão
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Imprime o termo, a cidade, a data e a linha de assinatura.
            </p>
          </div>
          <Switch
            checked={draft.termEnabled}
            disabled={!canManage || isSaving}
            aria-label="Incluir termo na impressão"
            className="shrink-0"
            onCheckedChange={(checked) =>
              setDraft((current) => ({ ...current, termEnabled: checked }))
            }
          />
        </div>

        <Field>
          <FieldLabel htmlFor="anamnesis-term-text">Texto do termo</FieldLabel>
          <FieldContent>
            <Textarea
              id="anamnesis-term-text"
              value={draft.termText}
              disabled={!canManage || isSaving}
              rows={7}
              maxLength={ANAMNESIS_TERM_TEXT_MAX}
              placeholder="Assumo inteira responsabilidade pelas informações aqui prestadas…"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  termText: event.target.value,
                }))
              }
            />
          </FieldContent>
        </Field>

        <Field>
          <FieldLabel htmlFor="anamnesis-term-city">Cidade</FieldLabel>
          <FieldContent>
            <Input
              id="anamnesis-term-city"
              value={draft.city}
              disabled={!canManage || isSaving}
              maxLength={80}
              placeholder="Canguçu"
              className="max-w-xs"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  city: event.target.value,
                }))
              }
            />
          </FieldContent>
        </Field>

        {canManage ? (
          <div className="flex justify-end">
            <Button
              disabled={!isDirty || isSaving}
              onClick={() => void handleSave()}
            >
              {isSaving ? <Spinner /> : <CheckIcon data-icon="inline-start" />}
              {isSaving ? "Salvando..." : "Salvar termo"}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
