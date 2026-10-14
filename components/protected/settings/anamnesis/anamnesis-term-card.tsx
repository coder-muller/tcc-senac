"use client"

import { useState } from "react"
import { toast } from "sonner"

import {
  ANAMNESIS_TERM_TEXT_MAX,
  type AnamnesisTerm,
} from "@/server/anamnesis/anamnesis-schema"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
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
      <CardContent className="flex flex-col gap-6 py-6">
        <div className="flex items-start justify-between gap-6">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-sm font-medium text-foreground">
              Incluir na impressão
            </p>
            <p className="text-sm text-pretty text-muted-foreground">
              Imprime o termo, a cidade, a data e a linha de assinatura.
            </p>
          </div>
          <Switch
            checked={draft.termEnabled}
            disabled={!canManage || isSaving}
            aria-label="Incluir termo na impressão"
            className="mt-0.5 shrink-0"
            onCheckedChange={(checked) =>
              setDraft((current) => ({ ...current, termEnabled: checked }))
            }
          />
        </div>

        <FieldGroup className="gap-5">
          <Field>
            <FieldLabel htmlFor="anamnesis-term-text">
              Texto do termo
            </FieldLabel>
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
          </Field>

          <Field>
            <FieldLabel htmlFor="anamnesis-term-city">Cidade</FieldLabel>
            <Input
              id="anamnesis-term-city"
              value={draft.city}
              disabled={!canManage || isSaving}
              maxLength={80}
              placeholder="Canguçu"
              className="sm:max-w-xs"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  city: event.target.value,
                }))
              }
            />
            <FieldDescription>
              Sai antes da data, na linha de assinatura.
            </FieldDescription>
          </Field>
        </FieldGroup>
      </CardContent>

      {canManage ? (
        <CardFooter className="justify-end gap-2 border-t bg-muted/40 py-3 [.border-t]:pt-3">
          {isDirty ? (
            <Button
              type="button"
              variant="ghost"
              disabled={isSaving}
              onClick={() => setDraft(term)}
            >
              Descartar
            </Button>
          ) : null}
          <Button
            disabled={!isDirty || isSaving}
            aria-busy={isSaving}
            onClick={() => void handleSave()}
          >
            {isSaving ? <Spinner data-icon="inline-start" /> : null}
            Salvar
          </Button>
        </CardFooter>
      ) : null}
    </Card>
  )
}
