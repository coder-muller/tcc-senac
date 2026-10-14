"use client"
import { cn } from "@/lib/utils"
import {
  DELETE_CUSTOMERS_MAX,
  type CustomerListItem,
} from "@/server/customers/customer-schema"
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
import { HugeiconsIcon } from "@hugeicons/react"
import { File01Icon } from "@hugeicons/core-free-icons"

const PREVIEW_LIMIT = 4

type DeleteCustomersDialogProps = {
  customers: CustomerListItem[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  isPending: boolean
}

export function DeleteCustomersDialog({
  customers,
  open,
  onOpenChange,
  onConfirm,
  isPending,
}: DeleteCustomersDialogProps) {
  const count = customers.length
  const blocked = customers.filter((customer) => customer.hasDocuments)
  // The server takes the batch whole, so the cap is enforced here too.
  const isOverLimit = count > DELETE_CUSTOMERS_MAX
  const isBlocked = blocked.length > 0 || isOverLimit
  // The blocked ones surface first so the reason the button is off is
  // never hidden behind "e mais N".
  const ordered = [
    ...blocked,
    ...customers.filter((customer) => !customer.hasDocuments),
  ]
  const preview = ordered.slice(0, PREVIEW_LIMIT)
  const rest = count - preview.length

  const description = isOverLimit
    ? `Exclua no máximo ${DELETE_CUSTOMERS_MAX} clientes por vez. Desmarque alguns para continuar.`
    : blocked.length > 0
      ? blocked.length === 1
        ? "Um dos clientes tem documentos vinculados. Exclua os documentos na ficha dele ou desmarque-o para continuar."
        : `${blocked.length} clientes têm documentos vinculados. Exclua os documentos nas fichas ou desmarque-os para continuar.`
      : count === 1
        ? "Este cadastro será apagado de forma permanente."
        : "Estes cadastros serão apagados de forma permanente."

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
          <DialogTitle>
            {count === 1 ? "Excluir cliente" : `Excluir ${count} clientes`}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <ul className="divide-y overflow-hidden rounded-lg border">
          {preview.map((customer) => (
            <li
              key={customer.id}
              className={cn(
                "flex min-w-0 items-center gap-3 px-3 py-2.5 leading-tight",
                customer.hasDocuments && "bg-muted/40"
              )}
            >
              <div className="min-w-0 flex-1">
                <span className="block truncate font-medium text-foreground">
                  {customer.name}
                </span>
                {customer.email ? (
                  <span className="block truncate text-xs text-muted-foreground">
                    {customer.email}
                  </span>
                ) : null}
              </div>
              {customer.hasDocuments ? (
                <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                  <HugeiconsIcon
                    icon={File01Icon}
                    strokeWidth={2}
                    className="size-3.5"
                    aria-hidden
                  />
                  Tem documentos
                </span>
              ) : null}
            </li>
          ))}
          {rest > 0 ? (
            <li className="bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              e mais {rest} {rest === 1 ? "cliente" : "clientes"}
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
            variant="destructive"
            disabled={isPending || isBlocked}
            aria-busy={isPending}
            onClick={onConfirm}
          >
            {isPending ? <Spinner /> : null}
            {isPending
              ? "Excluindo..."
              : count === 1
                ? "Excluir cliente"
                : `Excluir ${count} clientes`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
