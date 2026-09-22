"use client"

import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"

const PREVIEW_LIMIT = 4

export type DeletableItem = {
  id: string
  title: string
  subtitle?: ReactNode
}

type DeleteItemsDialogProps = {
  items: DeletableItem[]
  /** ["evento", "eventos"] */
  noun: [singular: string, plural: string]
  description: ReactNode
  /** Blocks confirming past what the server accepts in one batch. */
  maxItems?: number
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  isPending: boolean
  /** Verb in the title and confirm button. Defaults to "Excluir". */
  verb?: string
  /** Replaces "<verb> <count> <noun>" where that reads badly. */
  label?: (count: number) => string
  /** Matches the row dialogs: only what destroys something stays red. */
  confirmVariant?: "default" | "destructive"
  pendingLabel?: string
}

/** The confirmation behind every "Excluir" on a list, one or many. */
export function DeleteItemsDialog({
  items,
  noun,
  description,
  maxItems,
  open,
  onOpenChange,
  onConfirm,
  isPending,
  verb = "Excluir",
  label: labelOverride,
  confirmVariant = "destructive",
  pendingLabel = "Excluindo...",
}: DeleteItemsDialogProps) {
  const count = items.length
  const [singular, plural] = noun
  const isOverLimit = maxItems !== undefined && count > maxItems
  const preview = items.slice(0, PREVIEW_LIMIT)
  const rest = count - preview.length
  const label =
    labelOverride?.(count) ??
    (count === 1 ? `${verb} ${singular}` : `${verb} ${count} ${plural}`)

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next)
        }
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>
            {isOverLimit
              ? `Selecione no máximo ${maxItems} ${plural} por vez. Desmarque ${count - maxItems} para continuar.`
              : description}
          </DialogDescription>
        </DialogHeader>

        <ul className="divide-y overflow-hidden rounded-lg border">
          {preview.map((item) => (
            <li
              key={item.id}
              className="flex min-w-0 items-center gap-3 px-3 py-2.5 leading-tight"
            >
              <div className="min-w-0 flex-1">
                <span className="block truncate font-medium text-foreground">
                  {item.title}
                </span>
                {item.subtitle ? (
                  <span className="block truncate text-xs text-muted-foreground">
                    {item.subtitle}
                  </span>
                ) : null}
              </div>
            </li>
          ))}
          {rest > 0 ? (
            <li className="bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              e mais {rest} {rest === 1 ? singular : plural}
            </li>
          ) : null}
        </ul>

        <DialogFooter className="-mx-6 -mb-6 rounded-b-xl border-t bg-muted/40 px-6 py-4">
          <Button
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            variant={confirmVariant}
            disabled={isPending || isOverLimit}
            aria-busy={isPending}
            onClick={onConfirm}
          >
            {isPending ? <Spinner /> : null}
            {isPending ? pendingLabel : label}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
