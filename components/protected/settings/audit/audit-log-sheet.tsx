"use client"

import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import {
  auditLevelLabels,
  getAuditActionLabel,
  getAuditActionLevel,
} from "@/lib/audit/actions"
import { diffAuditSnapshots } from "@/lib/audit/diff"
import { formatAuditValue } from "@/lib/audit/format"
import { cn } from "@/lib/utils"
import type { AuditLogDetails } from "@/server/audit/audit-schema"
import {
  formatIpAddress,
  parseUserAgent,
} from "@/components/protected/account/utils"
import {
  getInitials,
  getRoleLabel,
} from "@/components/protected/settings/members/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"

import { auditLevelDotClassName } from "./audit-columns"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon } from "@hugeicons/core-free-icons"

type AuditLogSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  log: AuditLogDetails | undefined
  isLoading: boolean
  error: Error | null
}

function formatWhen(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value)
  return format(date, "dd/MM/yyyy HH:mm:ss", { locale: ptBR })
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm break-all">{value}</dd>
    </div>
  )
}

function DiffValue({ value }: { value: unknown }) {
  return (
    <span className="block font-mono text-xs break-all whitespace-pre-wrap">
      {formatAuditValue(value)}
    </span>
  )
}

export function AuditLogSheet({
  open,
  onOpenChange,
  log,
  isLoading,
  error,
}: AuditLogSheetProps) {
  const diffs = log ? diffAuditSnapshots(log.previous, log.next) : []
  const ipAddress = log ? formatIpAddress(log.ipAddress) : null
  const device = log ? parseUserAgent(log.userAgent) : null
  const deviceLabel = device
    ? [device.browser, device.os].filter(Boolean).join(" · ")
    : null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto sm:max-w-lg"
      >
        <SheetHeader className="border-b">
          <SheetTitle>
            {log ? getAuditActionLabel(log.action) : "Registro"}
          </SheetTitle>
          <SheetDescription>
            {log?.entityLabel || "Detalhes da alteração"}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6 p-4">
          {isLoading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : null}

          {error ? (
            <p className="text-sm text-destructive">
              {error.message || "Não foi possível carregar este registro"}
            </p>
          ) : null}

          {log && !isLoading ? (
            <>
              <div className="flex items-start gap-3">
                <Avatar>
                  {log.actorImage ? (
                    <AvatarImage src={log.actorImage} alt="" />
                  ) : null}
                  <AvatarFallback className="text-xs font-medium">
                    {getInitials(log.actorName)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {log.actorName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {log.actorEmail}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {getRoleLabel(log.actorRole)} · {formatWhen(log.createdAt)}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-0.5">
                  <dt className="text-xs text-muted-foreground">Impacto</dt>
                  <dd className="flex items-center gap-1.5 text-sm">
                    <span
                      aria-hidden
                      className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        auditLevelDotClassName[getAuditActionLevel(log.action)]
                      )}
                    />
                    {auditLevelLabels[getAuditActionLevel(log.action)]}
                  </dd>
                </div>
                <MetaRow label="IP" value={ipAddress ?? "Não disponível"} />
                <MetaRow
                  label="Dispositivo"
                  value={deviceLabel || "Não disponível"}
                />
                {log.sessionId ? (
                  <MetaRow label="Sessão" value={log.sessionId} />
                ) : null}
              </dl>

              <Separator />

              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-medium">Alterações</h3>
                {diffs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhum campo alterado neste registro.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {diffs.map((entry) => (
                      <li
                        key={entry.key}
                        className="rounded-md border px-3 py-2"
                      >
                        <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                          {entry.label}
                        </p>
                        {entry.kind === "added" ? (
                          <DiffValue value={entry.next} />
                        ) : entry.kind === "removed" ? (
                          <span className="text-muted-foreground line-through">
                            <DiffValue value={entry.previous} />
                          </span>
                        ) : (
                          <div className="flex flex-col gap-1">
                            <span className="text-muted-foreground line-through">
                              <DiffValue value={entry.previous} />
                            </span>
                            <DiffValue value={entry.next} />
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <Collapsible>
                <CollapsibleTrigger className="flex w-full items-center justify-between rounded-md text-sm font-medium text-muted-foreground hover:text-foreground">
                  JSON completo
                  <HugeiconsIcon
                    icon={ArrowDown01Icon}
                    strokeWidth={2}
                    className="size-4"
                  />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <pre className="mt-2 overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">
                    {JSON.stringify(
                      { previous: log.previous, next: log.next },
                      null,
                      2
                    )}
                  </pre>
                </CollapsibleContent>
              </Collapsible>
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}
