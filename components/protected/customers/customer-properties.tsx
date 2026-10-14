"use client"

import type { ReactNode } from "react"
import { format, formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import {
  Call02Icon,
  FingerPrintIcon,
  Mail01Icon,
} from "@hugeicons/core-free-icons"

import type { Customer } from "@/lib/db/schema"
import { formatDocument, formatPhone } from "@/lib/formatters"
import { CopyButton } from "@/components/ui/copy-value"
import { cn } from "@/lib/utils"

function PropertySection({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-1 border-t px-5 py-4 first:border-t-0">
      <div className="mb-1 flex min-h-6 items-center justify-between gap-2">
        <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function PropertyRow({
  label,
  icon: Icon,
  value,
  display,
  href,
  numeric = false,
  mono = false,
  copyable = true,
}: {
  label: string
  icon?: IconSvgElement
  value: string | null
  display?: string
  href?: string
  numeric?: boolean
  mono?: boolean
  copyable?: boolean
}) {
  const valueClassName = cn(
    "truncate text-sm",
    numeric && "tabular-nums",
    mono && "font-mono text-xs"
  )

  return (
    <div className="flex min-h-8 items-center justify-between gap-3">
      <dt className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
        {Icon ? (
          <HugeiconsIcon
            icon={Icon}
            strokeWidth={2}
            aria-hidden
            className="size-3.5"
          />
        ) : null}
        {label}
      </dt>
      <dd className="flex min-w-0 items-center justify-end gap-0.5">
        {value ? (
          <>
            {href ? (
              <a
                href={href}
                title={display ?? value}
                className={cn(
                  valueClassName,
                  "rounded-sm decoration-muted-foreground/50 underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:underline"
                )}
              >
                {display ?? value}
              </a>
            ) : (
              <span title={display ?? value} className={valueClassName}>
                {display ?? value}
              </span>
            )}
            {copyable ? <CopyButton value={value} label={label} /> : null}
          </>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </dd>
    </div>
  )
}

function formatCreatedAt(value: Date) {
  if (Number.isNaN(value.getTime())) return null

  return format(value, "d MMM yyyy", { locale: ptBR })
}

function formatUpdatedAt(value: Date) {
  if (Number.isNaN(value.getTime())) return null

  return formatDistanceToNow(value, { addSuffix: true, locale: ptBR })
}

type CustomerPropertiesProps = {
  customer: Customer
}

export function CustomerProperties({ customer }: CustomerPropertiesProps) {
  const createdAtLabel = formatCreatedAt(new Date(customer.createdAt))
  const updatedAtLabel = formatUpdatedAt(new Date(customer.updatedAt))

  return (
    <aside
      aria-label="Dados do cliente"
      className="flex flex-col rounded-xl bg-card shadow-xs ring-1 ring-foreground/10 lg:sticky lg:top-18 lg:self-start dark:ring-input"
    >
      <PropertySection title="Contato">
        <dl className="flex flex-col">
          <PropertyRow
            label="Telefone"
            icon={Call02Icon}
            value={customer.phone}
            display={customer.phone ? formatPhone(customer.phone) : undefined}
            href={customer.phone ? `tel:${customer.phone}` : undefined}
            numeric
          />
          <PropertyRow
            label="E-mail"
            icon={Mail01Icon}
            value={customer.email}
            href={customer.email ? `mailto:${customer.email}` : undefined}
          />
          <PropertyRow
            label="Documento"
            icon={FingerPrintIcon}
            value={customer.document}
            display={
              customer.document ? formatDocument(customer.document) : undefined
            }
            numeric
          />
        </dl>
      </PropertySection>

      <PropertySection
        title="Observações"
        action={
          customer.notes ? (
            <CopyButton value={customer.notes} label="observações" />
          ) : null
        }
      >
        {customer.notes ? (
          <p className="text-sm/relaxed text-pretty whitespace-pre-wrap">
            {customer.notes}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">—</p>
        )}
      </PropertySection>

      <PropertySection title="Registro">
        <dl className="flex flex-col">
          <PropertyRow
            label="Cliente desde"
            value={createdAtLabel}
            copyable={false}
          />
          <PropertyRow
            label="Atualizado"
            value={updatedAtLabel}
            copyable={false}
          />
          <PropertyRow label="ID" value={customer.id} mono />
        </dl>
      </PropertySection>
    </aside>
  )
}
