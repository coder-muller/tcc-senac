"use client"

import { useState } from "react"

import type {
  AnamnesisQuestion,
  AnamnesisSection,
} from "@/server/anamnesis/anamnesis-schema"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import { Spinner } from "@/components/ui/spinner"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowDown01Icon,
  DeleteIcon,
  RotateLeft01Icon,
} from "@hugeicons/core-free-icons"

const triggerClassName =
  "mx-2 cursor-pointer items-center gap-0 rounded-lg px-4 py-2 transition-colors duration-150 ease-out-strong outline-none select-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted/60"

const panelClassName =
  "h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-out-strong data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-[opacity] [&[hidden]:not([hidden='until-found'])]:hidden"

export type ArchivedItem =
  | { kind: "section"; section: AnamnesisSection }
  | { kind: "question"; question: AnamnesisQuestion; sectionTitle: string }

type AnamnesisArchivedCardProps = {
  items: ArchivedItem[]
  pendingId: string | null
  onRestore: (item: ArchivedItem) => void
  onDelete: (item: ArchivedItem) => Promise<void>
}

function itemId(item: ArchivedItem) {
  return item.kind === "section" ? item.section.id : item.question.id
}

function itemLabel(item: ArchivedItem) {
  return item.kind === "section" ? item.section.title : item.question.label
}

export function AnamnesisArchivedCard({
  items,
  pendingId,
  onRestore,
  onDelete,
}: AnamnesisArchivedCardProps) {
  const [deleteTarget, setDeleteTarget] = useState<ArchivedItem | null>(null)

  if (items.length === 0) {
    return null
  }

  const isDeleting = deleteTarget ? pendingId === itemId(deleteTarget) : false

  return (
    <>
      <Collapsible className="group/collapsible">
        <Card className="gap-0 py-2">
          <CollapsibleTrigger
            nativeButton={false}
            render={<CardHeader />}
            className={triggerClassName}
          >
            <CardTitle className="text-sm font-medium tabular-nums">
              {items.length === 1
                ? "1 item arquivado"
                : `${items.length} itens arquivados`}
            </CardTitle>
            <CardAction className="row-span-1 flex items-center gap-2 self-center">
              <HugeiconsIcon
                icon={ArrowDown01Icon}
                strokeWidth={2}
                aria-hidden
                className="size-4 text-muted-foreground transition-transform duration-200 ease-out-strong group-data-open/collapsible:rotate-180 motion-reduce:transition-none"
              />
            </CardAction>
          </CollapsibleTrigger>
          <CollapsibleContent className={panelClassName}>
            <CardContent className="px-2 pt-1 pb-2">
              <div className="flex flex-col">
                {items.map((item) => {
                  const id = itemId(item)
                  const isPending = pendingId === id

                  return (
                    <div
                      key={id}
                      className="group/row flex items-center gap-3 rounded-lg px-4 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-foreground">
                          {itemLabel(item)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.kind === "section"
                            ? "Seção"
                            : `Pergunta · ${item.sectionTitle}`}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isPending}
                        onClick={() => onRestore(item)}
                      >
                        {isPending ? (
                          <Spinner />
                        ) : (
                          <HugeiconsIcon
                            icon={RotateLeft01Icon}
                            strokeWidth={2}
                            data-icon="inline-start"
                          />
                        )}
                        Restaurar
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Excluir ${itemLabel(item)}`}
                        className="text-muted-foreground hover:text-destructive"
                        disabled={isPending}
                        onClick={() => setDeleteTarget(item)}
                      >
                        <HugeiconsIcon icon={DeleteIcon} strokeWidth={2} />
                      </Button>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      <CustomAlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title={
          deleteTarget?.kind === "section"
            ? "Excluir seção?"
            : "Excluir pergunta?"
        }
        description={
          <>
            Essa ação remove{" "}
            <span className="font-medium text-foreground">
              {deleteTarget ? itemLabel(deleteTarget) : ""}
            </span>{" "}
            de forma permanente, junto das respostas já preenchidas nos
            clientes.
          </>
        }
        confirmLabel="Excluir"
        isPending={isDeleting}
        pendingLabel="Excluindo..."
        onConfirm={() => {
          if (!deleteTarget) return

          void (async () => {
            try {
              await onDelete(deleteTarget)
              setDeleteTarget(null)
            } catch {
              // Keep the dialog open so the user can retry.
            }
          })()
        }}
      />
    </>
  )
}
