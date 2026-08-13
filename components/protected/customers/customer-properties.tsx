"use client"

import { PencilIcon } from "lucide-react"

import type { Customer } from "@/lib/db/schema"
import { formatDocument, formatPhone } from "@/lib/formatters"
import { Button } from "@/components/ui/button"
import { CopyValue } from "@/components/ui/copy-value"

type CustomerPropertiesProps = {
  customer: Customer
  canUpdate: boolean
  onEdit: () => void
}

function Property({
  label,
  value,
  display,
}: {
  label: string
  value: string | null
  display?: string
}) {
  return (
    <div className="flex min-h-10 flex-col justify-center gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm">
        {value ? (
          <CopyValue value={value} className="max-w-full">
            {display ?? value}
          </CopyValue>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </dd>
    </div>
  )
}

export function CustomerProperties({
  customer,
  canUpdate,
  onEdit,
}: CustomerPropertiesProps) {
  return (
    <aside className="flex flex-col gap-6 border-b pb-6 lg:sticky lg:top-20 lg:w-60 lg:shrink-0 lg:border-s lg:border-b-0 lg:ps-6 lg:pb-0">
      {canUpdate ? (
        <Button type="button" variant="outline" size="sm" onClick={onEdit}>
          <PencilIcon data-icon="inline-start" />
          Editar
        </Button>
      ) : null}

      <dl className="flex flex-col gap-4">
        <Property
          label="Telefone"
          value={customer.phone}
          display={customer.phone ? formatPhone(customer.phone) : undefined}
        />
        <Property label="E-mail" value={customer.email} />
        <Property
          label="Documento"
          value={customer.document}
          display={
            customer.document ? formatDocument(customer.document) : undefined
          }
        />
      </dl>

      <div className="flex flex-col gap-2">
        <p className="text-xs text-muted-foreground">Observações</p>
        {customer.notes ? (
          <>
            <p className="text-sm text-pretty whitespace-pre-wrap">
              {customer.notes}
            </p>
            <CopyValue value={customer.notes}>Copiar</CopyValue>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">—</p>
        )}
      </div>
    </aside>
  )
}
