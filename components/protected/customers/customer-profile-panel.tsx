"use client"

import type { Customer } from "@/lib/db/schema"
import { formatDocument, formatPhone } from "@/lib/formatters"

function EmptyValue() {
  return <span className="text-muted-foreground">—</span>
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-medium tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="text-sm text-pretty">{children}</dd>
    </div>
  )
}

type CustomerProfilePanelProps = {
  customer: Customer
}

export function CustomerProfilePanel({ customer }: CustomerProfilePanelProps) {
  return (
    <section
      role="tabpanel"
      id="customer-panel-profile"
      aria-labelledby="customer-tab-profile"
      className="flex flex-col gap-8"
    >
      <dl className="grid gap-6 sm:grid-cols-2">
        <Field label="Telefone">
          {customer.phone ? (
            <span className="tabular-nums">{formatPhone(customer.phone)}</span>
          ) : (
            <EmptyValue />
          )}
        </Field>
        <Field label="E-mail">
          {customer.email ? (
            <span className="break-all">{customer.email}</span>
          ) : (
            <EmptyValue />
          )}
        </Field>
        <Field label="Documento">
          {customer.document ? (
            <span className="tabular-nums">
              {formatDocument(customer.document)}
            </span>
          ) : (
            <EmptyValue />
          )}
        </Field>
      </dl>

      <Field label="Observações">
        {customer.notes ? (
          <p className="max-w-prose text-pretty whitespace-pre-wrap">
            {customer.notes}
          </p>
        ) : (
          <EmptyValue />
        )}
      </Field>
    </section>
  )
}
