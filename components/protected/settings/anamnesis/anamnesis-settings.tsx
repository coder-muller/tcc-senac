"use client"

import { useState, type CSSProperties, type ReactNode } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import {
  useAnamnesisPermissions,
  useAnamnesisTemplate,
  useAnamnesisTemplateMutations,
} from "@/hooks/use-anamnesis-template"
import { useOrganizationFeatureSettings } from "@/hooks/use-organization-settings"
import {
  anamnesisQuestionFormSchema,
  anamnesisSectionFormSchema,
  type AnamnesisQuestion,
  type AnamnesisQuestionFormInput,
  type AnamnesisSection,
  type AnamnesisSectionFormInput,
  type AnamnesisTerm,
} from "@/server/anamnesis/anamnesis-schema"
import { SettingsPageHeader } from "@/components/protected/settings/settings-page-header"
import { OrganizationPill } from "@/components/protected/settings/shared/organization-pill"
import { SettingsSection } from "@/components/protected/settings/shared/settings-section"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

import {
  AnamnesisArchivedCard,
  type ArchivedItem,
} from "./anamnesis-archived-card"
import { AnamnesisQuestionDialog } from "./anamnesis-question-dialog"
import { AnamnesisSectionCard } from "./anamnesis-section-card"
import { AnamnesisSectionDialog } from "./anamnesis-section-dialog"
import { AnamnesisTermCard } from "./anamnesis-term-card"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  SparklesIcon,
  ClipboardPlusIcon,
} from "@hugeicons/core-free-icons"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function moved(ids: string[], id: string, direction: -1 | 1) {
  const index = ids.indexOf(id)
  const target = index + direction

  if (index < 0 || target < 0 || target >= ids.length) {
    return null
  }

  const next = [...ids]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item!)

  return next
}

export function AnamnesisSettings() {
  const { data: features, isLoading: isLoadingFeatures } =
    useOrganizationFeatureSettings()
  const isEnabled = features?.anamnesisEnabled ?? false
  const {
    data: template,
    isLoading,
    error,
    refetch,
  } = useAnamnesisTemplate({ enabled: isEnabled })
  const { data: permissions } = useAnamnesisPermissions()
  const mutations = useAnamnesisTemplateMutations()

  const [sectionDialog, setSectionDialog] = useState<{
    section: AnamnesisSection | null
  } | null>(null)
  const [questionDialog, setQuestionDialog] = useState<{
    section: AnamnesisSection
    question: AnamnesisQuestion | null
  } | null>(null)
  const [pendingId, setPendingId] = useState<string | null>(null)

  const sectionForm = useForm<AnamnesisSectionFormInput>({
    resolver: zodResolver(anamnesisSectionFormSchema),
    defaultValues: { title: "" },
  })

  const questionForm = useForm<AnamnesisQuestionFormInput>({
    resolver: zodResolver(anamnesisQuestionFormSchema),
    defaultValues: { label: "", type: "short_text" },
  })

  const canManage = permissions?.canManageTemplate ?? false
  const sections = template?.sections ?? []
  const activeSections = sections.filter(
    (section) => section.archivedAt === null
  )

  const archivedItems: ArchivedItem[] = [
    ...sections
      .filter((section) => section.archivedAt !== null)
      .map((section) => ({ kind: "section" as const, section })),
    ...activeSections.flatMap((section) =>
      section.questions
        .filter((question) => question.archivedAt !== null)
        .map((question) => ({
          kind: "question" as const,
          question,
          sectionTitle: section.title,
        }))
    ),
  ]

  function openCreateSection() {
    sectionForm.reset({ title: "" })
    setSectionDialog({ section: null })
  }

  function openRenameSection(section: AnamnesisSection) {
    sectionForm.reset({ title: section.title })
    setSectionDialog({ section })
  }

  function openCreateQuestion(section: AnamnesisSection) {
    questionForm.reset({ label: "", type: "short_text" })
    setQuestionDialog({ section, question: null })
  }

  function openEditQuestion(question: AnamnesisQuestion) {
    const section = activeSections.find(
      (item) => item.id === question.sectionId
    )

    if (!section) return

    questionForm.reset({ label: question.label, type: question.type })
    setQuestionDialog({ section, question })
  }

  async function handleSubmitSection(data: AnamnesisSectionFormInput) {
    const editing = sectionDialog?.section ?? null

    try {
      if (editing) {
        await mutations.updateSection.mutateAsync({
          id: editing.id,
          title: data.title,
        })
        toast.success("Seção atualizada")
      } else {
        await mutations.createSection.mutateAsync({ title: data.title })
        toast.success("Seção criada")
      }

      setSectionDialog(null)
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível salvar a seção"))
    }
  }

  async function handleSubmitQuestion(data: AnamnesisQuestionFormInput) {
    if (!questionDialog) return

    const { section, question } = questionDialog

    try {
      if (question) {
        await mutations.updateQuestion.mutateAsync({
          id: question.id,
          label: data.label,
          type: data.type,
        })
        toast.success("Pergunta atualizada")
      } else {
        await mutations.createQuestion.mutateAsync({
          sectionId: section.id,
          label: data.label,
          type: data.type,
        })
        toast.success("Pergunta criada")
      }

      setQuestionDialog(null)
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível salvar a pergunta"))
    }
  }

  async function handleMoveSection(
    section: AnamnesisSection,
    direction: -1 | 1
  ) {
    const orderedIds = moved(
      activeSections.map((item) => item.id),
      section.id,
      direction
    )

    if (!orderedIds) return

    try {
      await mutations.reorderSections.mutateAsync({ orderedIds })
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Não foi possível reordenar as seções")
      )
    }
  }

  async function handleMoveQuestion(
    question: AnamnesisQuestion,
    direction: -1 | 1
  ) {
    const section = activeSections.find(
      (item) => item.id === question.sectionId
    )

    if (!section) return

    const orderedIds = moved(
      section.questions
        .filter((item) => item.archivedAt === null)
        .map((item) => item.id),
      question.id,
      direction
    )

    if (!orderedIds) return

    try {
      await mutations.reorderQuestions.mutateAsync({
        sectionId: section.id,
        orderedIds,
      })
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Não foi possível reordenar as perguntas")
      )
    }
  }

  async function handleArchive(
    kind: "section" | "question",
    id: string,
    archived: boolean
  ) {
    setPendingId(id)

    try {
      if (kind === "section") {
        await mutations.archiveSection.mutateAsync({ id, archived })
      } else {
        await mutations.archiveQuestion.mutateAsync({ id, archived })
      }

      toast.success(archived ? "Item arquivado" : "Item restaurado")
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível atualizar o item"))
    } finally {
      setPendingId(null)
    }
  }

  async function handleDeleteArchived(item: ArchivedItem) {
    const id = item.kind === "section" ? item.section.id : item.question.id
    setPendingId(id)

    try {
      if (item.kind === "section") {
        await mutations.deleteSection.mutateAsync({ id })
      } else {
        await mutations.deleteQuestion.mutateAsync({ id })
      }

      toast.success("Item excluído")
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível excluir o item"))
      throw error
    } finally {
      setPendingId(null)
    }
  }

  async function handleSeedTemplate() {
    try {
      await mutations.seedTemplate.mutateAsync()
      toast.success("Modelo aplicado")
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível aplicar o modelo"))
    }
  }

  async function handleSaveTerm(term: AnamnesisTerm) {
    await mutations.updateTerm.mutateAsync(term)
  }

  const isSubmittingSection =
    mutations.createSection.isPending || mutations.updateSection.isPending
  const isSubmittingQuestion =
    mutations.createQuestion.isPending || mutations.updateQuestion.isPending

  // Everything short of the template itself sits in one block under the rule.
  const state = (node: ReactNode) => (
    <div className="list-enter pt-8" style={enterStyle(2)}>
      {node}
    </div>
  )

  const content = (() => {
    if (isLoadingFeatures) {
      return state(<Skeleton className="h-40 w-full rounded-xl" />)
    }

    if (!isEnabled) {
      return state(
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HugeiconsIcon icon={ClipboardPlusIcon} strokeWidth={2} />
            </EmptyMedia>
            <EmptyTitle>Anamnese desativada</EmptyTitle>
            <EmptyDescription>
              Ative a anamnese nas configurações da empresa para montar o modelo
              de perguntas.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              variant="outline"
              nativeButton={false}
              render={
                <Link href="/settings/organization">Ir para empresa</Link>
              }
            />
          </EmptyContent>
        </Empty>
      )
    }

    if (isLoading) {
      return state(
        <div className="flex flex-col gap-4">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      )
    }

    if (error || !template) {
      return state(
        <ListErrorState
          title="Não foi possível carregar o modelo"
          onRetry={() => void refetch()}
        />
      )
    }

    if (activeSections.length === 0 && archivedItems.length === 0) {
      return state(
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HugeiconsIcon icon={ClipboardPlusIcon} strokeWidth={2} />
            </EmptyMedia>
            <EmptyTitle>Nenhuma pergunta ainda</EmptyTitle>
            <EmptyDescription>
              Comece pelo modelo sugerido — uma ficha clínica completa que você
              pode editar depois — ou monte o seu do zero.
            </EmptyDescription>
          </EmptyHeader>
          {canManage ? (
            <EmptyContent className="flex-row justify-center gap-2">
              <Button
                disabled={mutations.seedTemplate.isPending}
                onClick={() => void handleSeedTemplate()}
              >
                {mutations.seedTemplate.isPending ? (
                  <Spinner />
                ) : (
                  <HugeiconsIcon
                    icon={SparklesIcon}
                    strokeWidth={2}
                    data-icon="inline-start"
                  />
                )}
                Usar modelo sugerido
              </Button>
              <Button variant="outline" onClick={openCreateSection}>
                <HugeiconsIcon
                  icon={Add01Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
                Criar seção
              </Button>
            </EmptyContent>
          ) : null}
        </Empty>
      )
    }

    return (
      <div className="divide-y">
        <SettingsSection
          id="anamnesis-questions"
          index={2}
          title="Perguntas"
          description={
            canManage
              ? "Seções e perguntas da ficha, na ordem em que o cliente responde."
              : "Somente proprietários e administradores podem editar o modelo."
          }
        >
          <div className="flex flex-col gap-3">
            {activeSections.map((section, index) => (
              <AnamnesisSectionCard
                key={section.id}
                section={{
                  ...section,
                  questions: section.questions.filter(
                    (question) => question.archivedAt === null
                  ),
                }}
                canManage={canManage}
                isFirst={index === 0}
                isLast={index === activeSections.length - 1}
                onRename={openRenameSection}
                onMove={(target, direction) => {
                  void handleMoveSection(target, direction)
                }}
                onArchive={(target) => {
                  void handleArchive("section", target.id, true)
                }}
                onAddQuestion={openCreateQuestion}
                onEditQuestion={openEditQuestion}
                onMoveQuestion={(question, direction) => {
                  void handleMoveQuestion(question, direction)
                }}
                onArchiveQuestion={(question) => {
                  void handleArchive("question", question.id, true)
                }}
              />
            ))}

            {canManage ? (
              <button
                type="button"
                onClick={openCreateSection}
                className="flex h-12 items-center justify-center gap-2 rounded-xl border border-dashed text-sm font-medium text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:bg-muted/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <HugeiconsIcon
                  icon={Add01Icon}
                  strokeWidth={2}
                  aria-hidden
                  className="size-4"
                />
                Nova seção
              </button>
            ) : null}
          </div>
        </SettingsSection>

        {archivedItems.length > 0 ? (
          <SettingsSection
            id="anamnesis-archived"
            index={3}
            title="Arquivadas"
            description="Somem da ficha e da impressão, mas as respostas já preenchidas continuam guardadas."
          >
            <AnamnesisArchivedCard
              items={archivedItems}
              pendingId={pendingId}
              onRestore={(item) => {
                void handleArchive(
                  item.kind,
                  item.kind === "section" ? item.section.id : item.question.id,
                  false
                )
              }}
              onDelete={handleDeleteArchived}
            />
          </SettingsSection>
        ) : null}

        <SettingsSection
          id="anamnesis-term"
          index={archivedItems.length > 0 ? 4 : 3}
          title="Termo de responsabilidade"
          description="Sai apenas na ficha impressa, acima da linha de assinatura."
        >
          <AnamnesisTermCard
            term={template.term}
            canManage={canManage}
            isSaving={mutations.updateTerm.isPending}
            onSave={handleSaveTerm}
          />
        </SettingsSection>
      </div>
    )
  })()

  return (
    <>
      <div className="flex w-full flex-col">
        <SettingsPageHeader
          title="Anamnese"
          description="Perguntas padrão da ficha clínica dos clientes."
          context={<OrganizationPill />}
        />

        {content}
      </div>

      <AnamnesisSectionDialog
        isOpen={sectionDialog !== null}
        isEditing={Boolean(sectionDialog?.section)}
        isSubmitting={isSubmittingSection}
        form={sectionForm}
        onClose={() => setSectionDialog(null)}
        onSubmit={handleSubmitSection}
      />

      <AnamnesisQuestionDialog
        isOpen={questionDialog !== null}
        isEditing={Boolean(questionDialog?.question)}
        sectionTitle={questionDialog?.section.title ?? ""}
        isSubmitting={isSubmittingQuestion}
        form={questionForm}
        onClose={() => setQuestionDialog(null)}
        onSubmit={handleSubmitQuestion}
      />
    </>
  )
}
