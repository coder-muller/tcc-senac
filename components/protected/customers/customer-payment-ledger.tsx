"use client"

import { format, isSameYear } from "date-fns"
import { ptBR } from "date-fns/locale"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import {
  Alert02Icon,
  CancelCircleIcon,
  Cash01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
} from "@hugeicons/core-free-icons"

import { PAYMENT_METHOD_LABEL } from "@/lib/finances/payment-method"
import { formatBRL, parseDateValue } from "@/lib/formatters"
import {
  paymentKindLabel,
  type CustomerPayment,
  type CustomerPaymentFilter,
  type CustomerPaymentSort,
  type CustomerPaymentStatus,
  type CustomerPaymentTotals,
} from "@/lib/payments"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { RowCollapse } from "@/components/protected/list/row-collapse"
import type { RowMotion } from "@/components/protected/list/use-row-motion"

import {
  canPayPayment,
  CustomerPaymentRowActions,
  type PaymentPermissions,
} from "./customer-payment-row-actions"

/* ------------------------------------------------------------------------ */
/* Balance board                                                            */
/* ------------------------------------------------------------------------ */

const BOARD_ORDER = ["paid", "upcoming", "overdue"] as const

const BOARD_LABEL: Record<CustomerPaymentStatus, string> = {
  paid: "Recebido",
  upcoming: "A vencer",
  overdue: "Vencido",
}

/** Red stays for what is overdue, amber for what is still on its way. */
const BOARD_FILL: Record<CustomerPaymentStatus, string> = {
  paid: "bg-foreground/80",
  upcoming: "bg-calendar-waiting",
  overdue: "bg-destructive",
}

function toCents(amount: string) {
  return Math.round(Number(amount) * 100)
}

function formatCount(count: number) {
  return count === 1 ? "1 lançamento" : `${count} lançamentos`
}

type BalanceBoardProps = {
  totals: CustomerPaymentTotals
  filter: CustomerPaymentFilter
  onFilterChange: (filter: CustomerPaymentFilter) => void
}

/**
 * Everything the customer was ever charged as one bar, split into what came
 * in, what is on its way and what is late. The three figures under it are
 * also the quickest filter: press one to see only those, again to see all.
 */
export function CustomerPaymentBalanceBoard({
  totals,
  filter,
  onFilterChange,
}: BalanceBoardProps) {
  const cents = BOARD_ORDER.map((status) => toCents(totals[status].amount))
  const sum = cents.reduce((total, value) => total + value, 0)
  const paidShare = sum > 0 ? Math.round((cents[0]! / sum) * 100) : 0
  const shares = cents.map((value) => (sum > 0 ? value / sum : 0))
  const starts = shares.map((_, index) =>
    shares.slice(0, index).reduce((total, share) => total + share, 0)
  )

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-xs ring-1 ring-foreground/10 dark:ring-input">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground tabular-nums">
            {formatBRL(totals.paid.amount)}
          </span>{" "}
          recebidos de{" "}
          <span className="tabular-nums">{formatBRL(sum / 100)}</span>
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {paidShare}% em dia
        </p>
      </div>

      {/* Each segment is a full-width layer scaled to its share and moved to
          where the previous ones end, so a change of totals glides on
          transform alone. The whole bar draws itself in once on load. */}
      <div
        role="img"
        aria-label={BOARD_ORDER.map(
          (status) =>
            `${BOARD_LABEL[status]}: ${formatBRL(totals[status].amount)}`
        ).join(", ")}
        className="relative h-2 overflow-hidden rounded-full bg-muted motion-safe:animate-bar-draw"
      >
        {BOARD_ORDER.map((status, index) => {
          const share = shares[index]!
          const start = starts[index]!

          return (
            <span
              key={status}
              aria-hidden
              className={cn(
                "absolute inset-0 origin-left transition-[transform,opacity] duration-300 ease-(--ease-in-out-strong) motion-reduce:transition-none",
                BOARD_FILL[status],
                filter !== "all" && filter !== status && "opacity-25"
              )}
              style={{
                transform: `translateX(${start * 100}%) scaleX(${share})`,
              }}
            />
          )
        })}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {BOARD_ORDER.map((status) => {
          const total = totals[status]
          const isActive = filter === status

          return (
            <button
              key={status}
              type="button"
              aria-pressed={isActive}
              onClick={() => onFilterChange(isActive ? "all" : status)}
              className={cn(
                "flex min-w-0 flex-col items-start gap-0.5 rounded-lg px-3 py-2.5 text-left outline-none",
                "transition-[background-color,box-shadow,scale] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring/60 enabled:active:scale-[0.97] motion-reduce:enabled:active:scale-100",
                isActive
                  ? "bg-muted ring-1 ring-foreground/10"
                  : "hover:bg-muted/60",
                total.count === 0 && !isActive && "opacity-60"
              )}
            >
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span
                  aria-hidden
                  className={cn("size-1.5 rounded-full", BOARD_FILL[status])}
                />
                {BOARD_LABEL[status]}
              </span>
              <span
                className={cn(
                  "truncate font-heading text-base font-semibold tracking-tight sm:text-lg",
                  status === "overdue" && total.count > 0 && "text-destructive"
                )}
              >
                {formatBRL(total.amount)}
              </span>
              <span className="truncate text-[11px] text-muted-foreground tabular-nums">
                {formatCount(total.count)}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function CustomerPaymentBalanceBoardSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-xs ring-1 ring-foreground/10 dark:ring-input">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-3 w-16" />
      </div>
      <Skeleton className="h-2 w-full rounded-full" />
      <div className="grid grid-cols-3 gap-2">
        {BOARD_ORDER.map((status) => (
          <div key={status} className="flex flex-col gap-1.5 px-3 py-2.5">
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-2.5 w-16" />
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Ledger                                                                   */
/* ------------------------------------------------------------------------ */

function formatDay(value: string | null) {
  const date = parseDateValue(value)
  if (!date) return null

  const pattern = isSameYear(date, new Date()) ? "d MMM" : "d MMM yyyy"

  return format(date, pattern, { locale: ptBR }).replace(".", "")
}

/** Every session of a package shares the title; the day tells them apart. */
function formatSessionDay(date: Date) {
  const pattern = isSameYear(date, new Date())
    ? "EEE, d MMM 'às' HH:mm"
    : "d MMM yyyy 'às' HH:mm"

  return format(date, pattern, { locale: ptBR }).replaceAll(".", "")
}

function isCanceledEvent(payment: CustomerPayment) {
  return payment.eventCanceledAt !== null && payment.seriesId === null
}

type Glyph = { icon: IconSvgElement; className: string; label: string }

function statusGlyph(payment: CustomerPayment): Glyph {
  if (isCanceledEvent(payment)) {
    return {
      icon: CancelCircleIcon,
      className: "bg-muted text-muted-foreground",
      label: "Evento cancelado",
    }
  }

  switch (payment.status) {
    case "overdue":
      return {
        icon: Alert02Icon,
        className: "bg-destructive/10 text-destructive",
        label: "Vencido",
      }
    case "upcoming":
      return {
        icon: Clock01Icon,
        className: "bg-calendar-waiting/10 text-calendar-waiting",
        label: "A vencer",
      }
    case "paid":
      return {
        icon: CheckmarkCircle02Icon,
        className: "bg-muted text-foreground/70",
        label: "Pago",
      }
  }
}

/** "Sessão 3/8 · qui, 16 out às 14:00 · vence 12 out" */
function describeLine(payment: CustomerPayment) {
  const kind = paymentKindLabel(payment)
  const session =
    payment.seriesId && payment.eventStart
      ? formatSessionDay(payment.eventStart)
      : null
  const canceledSession = payment.seriesId && payment.eventCanceledAt

  let when: string | null
  if (payment.status === "paid") {
    const day = formatDay(payment.paidOn ?? payment.sortDate)
    const method = payment.paymentMethod
      ? PAYMENT_METHOD_LABEL[payment.paymentMethod]
      : null
    when = [day ? `pago em ${day}` : "pago", method].filter(Boolean).join(" · ")
  } else {
    const day = formatDay(payment.dueDate ?? payment.sortDate)
    when = day
      ? payment.status === "overdue"
        ? `venceu em ${day}`
        : `vence em ${day}`
      : null
  }

  return [kind, session, canceledSession ? "cancelada" : null, when]
    .filter(Boolean)
    .join(" · ")
}

const GROUP_LABEL: Record<CustomerPaymentStatus, string> = {
  overdue: "Vencidos",
  upcoming: "A vencer",
  paid: "Recebidos",
}

type LedgerGroup = { key: string; label: string; payments: CustomerPayment[] }

/**
 * "Em aberto primeiro" already runs overdue → upcoming → paid, so the list
 * splits where the status changes; the date orders split by month.
 */
function groupLedger(
  payments: CustomerPayment[],
  sort: CustomerPaymentSort
): LedgerGroup[] {
  const groups: LedgerGroup[] = []

  for (const payment of payments) {
    const date = parseDateValue(payment.sortDate)
    const key =
      sort === "status"
        ? payment.status
        : date
          ? format(date, "yyyy-MM")
          : "sem-data"
    const last = groups[groups.length - 1]

    if (last && last.key === key) {
      last.payments.push(payment)
      continue
    }

    const monthLabel = date
      ? format(date, isSameYear(date, new Date()) ? "MMMM" : "MMMM 'de' yyyy", {
          locale: ptBR,
        })
      : "Sem data"

    groups.push({
      key,
      label:
        sort === "status"
          ? GROUP_LABEL[payment.status]
          : monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1),
      payments: [payment],
    })
  }

  return groups
}

type LedgerRowProps = {
  payment: CustomerPayment
  motion: RowMotion | undefined
  permissions: PaymentPermissions
  selectable: boolean
  selected: boolean
  isSelecting: boolean
  isBusy: boolean
  onSelectedChange: (selected: boolean) => void
  onPay: () => void
  onEdit: () => void
  onUnpay: () => void
  onDelete: () => void
}

function LedgerRow({
  payment,
  motion,
  permissions,
  selectable,
  selected,
  isSelecting,
  isBusy,
  onSelectedChange,
  onPay,
  onEdit,
  onUnpay,
  onDelete,
}: LedgerRowProps) {
  const glyph = statusGlyph(payment)
  const isPaid = payment.status === "paid"
  const isOverdue = payment.status === "overdue"
  const canPay = canPayPayment(payment, permissions)
  const amount = formatBRL(payment.paidAmount ?? payment.amount)
  // The box takes the glyph's place: under the pointer, once anything is
  // selected, or always on touch screens, which have no hover to reveal it.
  const showBox = selectable && (isSelecting || selected)

  return (
    // Padding lives on the item, so it collapses with the row.
    <RowCollapse
      as="li"
      rowId={payment.id}
      motion={motion}
      className={cn(
        "group/row relative py-2.5",
        "transition-colors duration-150 ease-out [@media(hover:hover)]:hover:bg-muted/40",
        selected &&
          "bg-brand-muted/40 [@media(hover:hover)]:hover:bg-brand-muted/50"
      )}
    >
      <div className="flex min-h-11 items-center gap-3 px-4">
        <div className="relative grid size-8 shrink-0 place-items-center">
          <span
            className={cn(
              "col-start-1 row-start-1 grid size-8 place-items-center rounded-full transition-[opacity,scale] duration-150 ease-out",
              glyph.className,
              selectable &&
                "[@media(hover:none)]:scale-75 [@media(hover:none)]:opacity-0",
              selectable &&
                "[@media(hover:hover)]:group-focus-within/row:scale-75 [@media(hover:hover)]:group-focus-within/row:opacity-0 [@media(hover:hover)]:group-hover/row:scale-75 [@media(hover:hover)]:group-hover/row:opacity-0",
              showBox && "scale-75 opacity-0"
            )}
          >
            <HugeiconsIcon
              icon={glyph.icon}
              strokeWidth={2}
              aria-hidden
              className="size-4"
            />
          </span>
          <span className="sr-only">{glyph.label}</span>
          {selectable ? (
            <Checkbox
              aria-label={`Selecionar ${paymentKindLabel(payment)} de ${payment.title}`}
              checked={selected}
              onCheckedChange={(checked) => onSelectedChange(checked === true)}
              className={cn(
                "col-start-1 row-start-1 transition-opacity duration-150 ease-out",
                !showBox &&
                  "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/row:opacity-100 [@media(hover:hover)]:group-hover/row:opacity-100"
              )}
            />
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={cn(
              "truncate text-sm font-medium",
              isPaid && "text-foreground/70"
            )}
            title={payment.title}
          >
            {payment.title}
          </span>
          {/* Wraps on phones, where the line is longest for its room; wider
            rows keep one line with the full text on hover. */}
          <span
            title={describeLine(payment)}
            className={cn(
              "text-xs text-pretty text-muted-foreground tabular-nums sm:truncate",
              isOverdue && "text-destructive/80"
            )}
          >
            {describeLine(payment)}
          </span>
        </div>

        {canPay ? (
          <Button
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={onPay}
            aria-label={`Registrar pagamento de ${amount} em ${payment.title}`}
            // Out of sight until the row is pointed at or focused. It sits
            // before the amount, so the figures stay flush right whether or
            // not a row can be paid. Touch screens have no hover, so there it
            // simply stays.
            className="transition-opacity duration-150 ease-out group-focus-within/row:opacity-100 max-sm:hidden [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/row:opacity-100"
          >
            <HugeiconsIcon
              icon={Cash01Icon}
              strokeWidth={2}
              data-icon="inline-start"
            />
            Pagar
          </Button>
        ) : null}
        <span
          className={cn(
            "shrink-0 text-right font-heading text-base font-semibold tracking-tight",
            isPaid && "font-medium text-muted-foreground",
            isOverdue && "text-destructive"
          )}
        >
          {amount}
        </span>

        <div className="flex shrink-0 items-center justify-end">
          <span className="inline-flex transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0">
            <CustomerPaymentRowActions
              payment={payment}
              permissions={permissions}
              isBusy={isBusy}
              onPay={onPay}
              onEdit={onEdit}
              onUnpay={onUnpay}
              onDelete={onDelete}
            />
          </span>
        </div>
      </div>
    </RowCollapse>
  )
}

type CustomerPaymentLedgerProps = {
  payments: CustomerPayment[]
  sort: CustomerPaymentSort
  /** Which rows are collapsing or expanding, from `useRowMotion`. */
  motionOf: (payment: CustomerPayment) => RowMotion | undefined
  permissions: PaymentPermissions
  isSelectable: (payment: CustomerPayment) => boolean
  selection: Record<string, boolean>
  onSelectionChange: (id: string, selected: boolean) => void
  busyPaymentIds: ReadonlySet<string>
  onPay: (payment: CustomerPayment) => void
  onEdit: (payment: CustomerPayment) => void
  onUnpay: (payment: CustomerPayment) => void
  onDelete: (payments: CustomerPayment[]) => void
}

export function CustomerPaymentLedger({
  payments,
  sort,
  motionOf,
  permissions,
  isSelectable,
  selection,
  onSelectionChange,
  busyPaymentIds,
  onPay,
  onEdit,
  onUnpay,
  onDelete,
}: CustomerPaymentLedgerProps) {
  const groups = groupLedger(payments, sort)
  const isSelecting = payments.some((payment) => selection[payment.id] === true)

  return (
    <div className="flex flex-col">
      {groups.map((group) => (
        // A group whose rows all leave collapses with its header, so nothing
        // jumps when the refetch drops it.
        <RowCollapse
          key={group.key}
          rowId={`group:${group.key}`}
          motion={
            group.payments.every((payment) => motionOf(payment) === "exit")
              ? "exit"
              : undefined
          }
        >
          <section aria-label={group.label}>
            <h3 className="sticky top-14 z-20 flex h-9 items-center border-b bg-card/90 px-4 text-xs font-medium text-muted-foreground backdrop-blur-sm">
              {group.label}
            </h3>
            <ol className="flex flex-col divide-y">
              {group.payments.map((payment) => (
                <LedgerRow
                  key={payment.id}
                  payment={payment}
                  motion={motionOf(payment)}
                  permissions={permissions}
                  selectable={isSelectable(payment)}
                  selected={selection[payment.id] === true}
                  isSelecting={isSelecting}
                  isBusy={busyPaymentIds.has(payment.id)}
                  onSelectedChange={(selected) =>
                    onSelectionChange(payment.id, selected)
                  }
                  onPay={() => onPay(payment)}
                  onEdit={() => onEdit(payment)}
                  onUnpay={() => onUnpay(payment)}
                  onDelete={() => onDelete([payment])}
                />
              ))}
            </ol>
          </section>
        </RowCollapse>
      ))}
    </div>
  )
}

const SKELETON_TITLE_WIDTHS = ["w-44", "w-32", "w-52", "w-36", "w-40", "w-28"]
const SKELETON_LINE_WIDTHS = ["w-48", "w-56", "w-40", "w-52", "w-44", "w-36"]
const SKELETON_AMOUNT_WIDTHS = ["w-20", "w-16", "w-24", "w-20", "w-16", "w-24"]

/** Mirrors the ledger: a group header, then rows with the same padding. */
export function CustomerPaymentLedgerSkeleton() {
  return (
    <div className="flex flex-col" aria-hidden>
      <div className="flex h-9 items-center border-b px-4">
        <Skeleton className="h-3 w-16" />
      </div>
      <div className="flex flex-col divide-y">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="py-2.5">
            <div className="flex min-h-11 items-center gap-3 px-4">
              <Skeleton className="size-8 shrink-0 rounded-full" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton
                  className={cn("h-3.5", SKELETON_TITLE_WIDTHS[index])}
                />
                <Skeleton
                  className={cn("h-3 max-w-full", SKELETON_LINE_WIDTHS[index])}
                />
              </div>
              <Skeleton
                className={cn("h-4 shrink-0", SKELETON_AMOUNT_WIDTHS[index])}
              />
              <div className="w-8 shrink-0" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
