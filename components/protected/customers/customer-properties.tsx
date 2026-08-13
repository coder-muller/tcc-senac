"use client"

import type { Customer } from "@/lib/db/schema"
import { formatDocument, formatPhone } from "@/lib/formatters"
import { CopyButton } from "@/components/ui/copy-value"
import { cn } from "@/lib/utils"

type CustomerPropertiesProps = {
  customer: Customer
}

function Property({
  label,
  value,
  display,
  numeric = false,
}: {
  label: string
  value: string | null
  display?: string
  numeric?: boolean
}) {
  return (
    <div className="group/property flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="flex min-h-8 items-center gap-1">
        {value ? (
          <>
            <span
              title={display ?? value}
              className={cn(
                "min-w-0 flex-1 truncate text-sm",
                numeric && "tabular-nums"
              )}
            >
              {display ?? value}
            </span>
            <CopyButton value={value} label={label} />
          </>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </dd>
    </div>
  )
}

export function CustomerProperties({ customer }: CustomerPropertiesProps) {
  return (
    <aside className="flex flex-col gap-10 border-b pb-8 lg:sticky lg:top-20 lg:w-72 lg:border-s lg:border-b-0 lg:ps-10 lg:pb-0">
      <dl className="flex flex-col gap-8">
        <Property
          label="Telefone"
          value={customer.phone}
          display={customer.phone ? formatPhone(customer.phone) : undefined}
          numeric
        />
        <Property label="E-mail" value={customer.email} />
        <Property
          label="Documento"
          value={customer.document}
          display={
            customer.document ? formatDocument(customer.document) : undefined
          }
          numeric
        />
      </dl>

      <div className="group/property flex flex-col gap-2">
        <div className="flex min-h-8 items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">Observações</p>
          {customer.notes ? (
            <CopyButton value={customer.notes} label="observações" />
          ) : null}
        </div>
        {customer.notes ? (
          <p className="text-sm text-pretty whitespace-pre-wrap">
            {customer.notes}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">—</p>
        )}
      </div>
    </aside>
  )
}
