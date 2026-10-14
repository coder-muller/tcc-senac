"use client"

import { useEffect, useState, type CSSProperties } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"
import { toast } from "sonner"

import { useAnamnesisPermissions } from "@/hooks/use-anamnesis-template"
import { useCustomerAnamnesis } from "@/hooks/use-customer-anamnesis"
import { useHotkey } from "@/hooks/use-hotkey"
import { useOrganizationFeatureSettings } from "@/hooks/use-organization-settings"
import { countAnsweredQuestions } from "@/lib/anamnesis/answers"
import { cn } from "@/lib/utils"
import type { AnamnesisAnswers } from "@/server/anamnesis/anamnesis-schema"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

import { CustomerAnamnesisForm } from "./customer-anamnesis-form"
import { CustomerSectionHeader } from "./customer-section-header"
import { ListCard } from "@/components/protected/list/list-card"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Tick02Icon,
  ArrowDown01Icon,
  ClipboardPlusIcon,
  PrinterIcon,
} from "@hugeicons/core-free-icons"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function AnamnesisSkeleton() {
  return (
    <ListCard>
      <div className="flex flex-col">
        {Array.from({ length: 2 }, (_, section) => (
          <div key={section} className="border-b last:border-b-0">
            <div className="flex items-center justify-between border-b px-5 py-3">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-3 w-8" />
            </div>
            {Array.from({ length: 3 }, (_, row) => (
              <div
                key={row}
                className="flex h-13 items-center justify-between border-b px-5 last:border-b-0"
              >
                <Skeleton className="h-3.5 w-48" />
                <Skeleton className="h-8 w-24 rounded-md" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </ListCard>
  )
}

/**
 * Slides up from the bottom the moment something differs from what is saved
 * and slides away once it matches again. Always mounted, so a change of mind
 * mid-motion reverses the transition instead of restarting it. On phones it
 * clears the dock.
 */
function UnsavedChangesBar({
  isVisible,
  isSaving,
  onDiscard,
  onSave,
}: {
  isVisible: boolean
  isSaving: boolean
  onDiscard: () => void
  onSave: () => void
}) {
  return (
    <div
      role="region"
      aria-label="Alterações não salvas"
      aria-hidden={!isVisible}
      inert={isVisible ? undefined : true}
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+5rem)] z-30 flex justify-center px-4 md:bottom-6",
        "transition-[opacity,translate] duration-200 ease-(--ease-out-strong) motion-reduce:transition-opacity",
        isVisible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
      )}
    >
      <div className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-xl border bg-popover/95 py-2 pr-2 pl-4 text-popover-foreground shadow-lg backdrop-blur-md">
        <p className="min-w-0 truncate text-sm font-medium">
          Alterações não salvas
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            disabled={isSaving}
            onClick={onDiscard}
          >
            Descartar
          </Button>
          <Button
            size="sm"
            disabled={isSaving}
            onClick={onSave}
            aria-keyshortcuts="Meta+S Control+S"
            className="duration-[160ms] ease-out active:scale-[0.97]"
          >
            {isSaving ? (
              <Spinner />
            ) : (
              <HugeiconsIcon
                icon={Tick02Icon}
                strokeWidth={2}
                data-icon="inline-start"
              />
            )}
            {isSaving ? "Salvando..." : "Salvar"}
            {isSaving ? null : (
              <ShortcutKbd keys={["mod", "s"]} data-icon="inline-end" />
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

function readDraft(key: string): AnamnesisAnswers | null {
  if (typeof window === "undefined") return null

  try {
    const raw = window.sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as AnamnesisAnswers) : null
  } catch {
    return null
  }
}

function writeDraft(key: string, draft: AnamnesisAnswers | null) {
  try {
    if (draft) window.sessionStorage.setItem(key, JSON.stringify(draft))
    else window.sessionStorage.removeItem(key)
  } catch {
    // Storage can be unavailable; the draft then lives only in memory.
  }
}

function answersEqual(a: AnamnesisAnswers, b: AnamnesisAnswers) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])

  for (const key of keys) {
    const left = a[key]
    const right = b[key]

    if ((left?.checked ?? null) !== (right?.checked ?? null)) return false
    if ((left?.text ?? "") !== (right?.text ?? "")) return false
  }

  return true
}

export function CustomerAnamnesisPage() {
  const { customerId } = useParams<{ customerId: string }>()
  const { data: features, isLoading: isLoadingFeatures } =
    useOrganizationFeatureSettings()
  const anamnesisEnabled = features?.anamnesisEnabled ?? false
  const { data: anamnesisPermissions } = useAnamnesisPermissions()
  const canFill = anamnesisPermissions?.canFill ?? false

  const {
    anamnesis,
    isLoadingAnamnesis,
    errorAnamnesis,
    refetchAnamnesis,
    saveAnamnesis,
  } = useCustomerAnamnesis(customerId)

  // A section link or a numeric shortcut unmounts this page without any
  // `beforeunload`, so the draft outlives the page in session storage and
  // comes back with the bar when the user returns.
  const draftKey = `anamnesis-draft:${customerId}`
  const [draft, setDraftState] = useState<AnamnesisAnswers | null>(() =>
    readDraft(draftKey)
  )

  function setDraft(next: AnamnesisAnswers | null) {
    setDraftState(next)
    writeDraft(draftKey, next)
  }

  const record = anamnesis?.record
  const answers = draft ?? record?.answers ?? {}
  const isDirty =
    draft !== null &&
    record !== undefined &&
    !answersEqual(draft, record.answers)

  // Leaving with unsaved answers is the one thing the bar cannot catch.
  useEffect(() => {
    if (!isDirty) return

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
    }

    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [isDirty])

  async function handleSave() {
    if (!draft || !isDirty || saveAnamnesis.isPending) return

    try {
      await saveAnamnesis.mutateAsync(draft)
      setDraft(null)
      toast.success("Anamnese salva")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar a anamnese"
      )
    }
  }

  useHotkey({
    key: "s",
    mod: true,
    handler: () => void handleSave(),
    enabled: isDirty,
    ignoreWhenTyping: false,
  })

  function handleChange(
    questionId: string,
    value: { checked?: boolean; text?: string }
  ) {
    setDraft({
      ...(draft ?? record?.answers ?? {}),
      [questionId]: {
        ...(value.checked === undefined ? {} : { checked: value.checked }),
        ...(value.text === undefined ? {} : { text: value.text }),
      },
    })
  }

  if (!isLoadingFeatures && !anamnesisEnabled) {
    return (
      <section aria-label="Anamnese" className="flex flex-col gap-4">
        <CustomerSectionHeader title="Anamnese" />
        <ListCard>
          <Empty className="border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <HugeiconsIcon icon={ClipboardPlusIcon} strokeWidth={2} />
              </EmptyMedia>
              <EmptyTitle>Anamnese desativada</EmptyTitle>
              <EmptyDescription>
                Ative a ficha de anamnese nas configurações da empresa para
                preencher a dos clientes.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <Link href="/settings/anamnesis">Ir para configurações</Link>
                }
              />
            </EmptyContent>
          </Empty>
        </ListCard>
      </section>
    )
  }

  if (isLoadingAnamnesis || isLoadingFeatures) {
    return (
      <section aria-label="Anamnese" className="flex flex-col gap-4">
        <CustomerSectionHeader title="Anamnese" />
        <AnamnesisSkeleton />
      </section>
    )
  }

  if (errorAnamnesis || !anamnesis || !record) {
    return (
      <section aria-label="Anamnese" className="flex flex-col gap-4">
        <CustomerSectionHeader title="Anamnese" />
        <ListCard>
          <ListErrorState
            title="Não foi possível carregar a anamnese"
            onRetry={() => void refetchAnamnesis()}
          />
        </ListCard>
      </section>
    )
  }

  const { template } = anamnesis
  const sections = template.sections.filter(
    (section) => section.questions.length > 0
  )
  const { total, answered } = countAnsweredQuestions(sections, answers)

  if (total === 0) {
    return (
      <section aria-label="Anamnese" className="flex flex-col gap-4">
        <CustomerSectionHeader title="Anamnese" />
        <ListCard>
          <Empty className="border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <HugeiconsIcon icon={ClipboardPlusIcon} strokeWidth={2} />
              </EmptyMedia>
              <EmptyTitle>Modelo de anamnese vazio</EmptyTitle>
              <EmptyDescription>
                Cadastre as perguntas padrão nas configurações para começar a
                preencher a ficha dos clientes.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <Link href="/settings/anamnesis">Configurar perguntas</Link>
                }
              />
            </EmptyContent>
          </Empty>
        </ListCard>
      </section>
    )
  }

  const updatedLabel = record.updatedAt
    ? `atualizada ${formatDistanceToNow(record.updatedAt, {
        addSuffix: true,
        locale: ptBR,
      })}${record.updatedBy ? ` por ${record.updatedBy.name}` : ""}`
    : "ainda não preenchida"

  return (
    <>
      <section
        aria-label="Anamnese"
        className={cn("flex flex-col gap-4", isDirty && "pb-20")}
      >
        <div className="list-enter" style={enterStyle(1)}>
          <CustomerSectionHeader
            title="Anamnese"
            summary={`${answered} de ${total} respondidas · ${updatedLabel}`}
          >
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="outline" size="sm">
                    <HugeiconsIcon
                      icon={PrinterIcon}
                      strokeWidth={2}
                      data-icon="inline-start"
                    />
                    Imprimir
                    <HugeiconsIcon
                      icon={ArrowDown01Icon}
                      strokeWidth={2}
                      data-icon="inline-end"
                    />
                  </Button>
                }
              />
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  nativeButton={false}
                  render={
                    <Link
                      href={`/customers/${customerId}/anamnesis/print?mode=filled`}
                      target="_blank"
                    >
                      Ficha preenchida
                    </Link>
                  }
                />
                <DropdownMenuItem
                  nativeButton={false}
                  render={
                    <Link
                      href={`/customers/${customerId}/anamnesis/print?mode=blank`}
                      target="_blank"
                    >
                      Ficha em branco
                    </Link>
                  }
                />
              </DropdownMenuContent>
            </DropdownMenu>
          </CustomerSectionHeader>
        </div>

        <div className="list-enter" style={enterStyle(2)}>
          <ListCard>
            <CustomerAnamnesisForm
              sections={sections}
              answers={answers}
              isDisabled={!canFill || saveAnamnesis.isPending}
              onChange={handleChange}
            />
          </ListCard>
        </div>
      </section>

      <UnsavedChangesBar
        isVisible={isDirty}
        isSaving={saveAnamnesis.isPending}
        onDiscard={() => setDraft(null)}
        onSave={() => void handleSave()}
      />
    </>
  )
}
