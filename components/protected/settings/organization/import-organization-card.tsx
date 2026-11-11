"use client"

import { useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { FileCodeIcon, FileUploadIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { MAX_IMPORT_FILE_BYTES, parseOrganizationImport } from "@/lib/import"
import { formatFileSize } from "@/lib/formatters"
import {
  useImportOrganization,
  useOrganizationImportStatus,
} from "@/hooks/use-organization-import"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

type ImportCounts = {
  customers: number
  events: number
  transactions: number
}

type ImportOrganizationCardProps = {
  enabled: boolean
}

/** Next refuses an oversized action body before our code runs, with an English
 *  framework message; say what happened instead of echoing it. */
function importErrorMessage(error: Error) {
  return /body|exceed|limit|too large|413/i.test(error.message)
    ? "O arquivo é grande demais para o servidor. Divida os dados em arquivos menores e importe de novo."
    : error.message
}

function countsLabel(counts: ImportCounts) {
  return `${counts.customers} cliente(s), ${counts.events} evento(s) e ${counts.transactions} transação(ões)`
}

export function ImportOrganizationCard({
  enabled,
}: ImportOrganizationCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [payload, setPayload] = useState<unknown>(null)
  const [counts, setCounts] = useState<ImportCounts | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const status = useOrganizationImportStatus({ enabled })
  const importOrganization = useImportOrganization()
  const isImporting = importOrganization.isPending
  const isEmpty = status.data?.isEmpty ?? false
  const canChooseFile = enabled && isEmpty && !status.isLoading && !isImporting

  function resetFileInput() {
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  function clearPreview() {
    setErrors([])
    setPayload(null)
    setCounts(null)
    setFileName(null)
    setConfirmOpen(false)
    resetFileInput()
  }

  async function handleFileChange(fileList: FileList | null) {
    const file = fileList?.[0]

    if (!file) return

    setErrors([])
    setPayload(null)
    setCounts(null)
    setFileName(file.name)

    if (file.size > MAX_IMPORT_FILE_BYTES) {
      setErrors([
        `O arquivo deve ter no máximo ${formatFileSize(MAX_IMPORT_FILE_BYTES)}.`,
      ])
      resetFileInput()
      return
    }

    let json: unknown

    try {
      json = JSON.parse(await file.text()) as unknown
    } catch {
      setErrors(["O arquivo não é um JSON válido."])
      resetFileInput()
      return
    }

    const parsed = parseOrganizationImport(json)

    if (!parsed.data) {
      setErrors(parsed.errors)
      resetFileInput()
      return
    }

    setPayload(json)
    setCounts({
      customers: parsed.data.customers.length,
      events: parsed.data.events.length,
      transactions: parsed.data.transactions.length,
    })
    setConfirmOpen(true)
    resetFileInput()
  }

  function handleConfirm() {
    if (!payload || isImporting) return

    importOrganization.mutate(payload, {
      onSuccess: (result) => {
        toast.success("Dados importados com sucesso", {
          description: countsLabel(result),
        })
        clearPreview()
      },
      onError: (error) => {
        toast.error("Não foi possível importar os dados", {
          description: importErrorMessage(error),
        })
        setConfirmOpen(false)
      },
    })
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
            >
              <HugeiconsIcon
                icon={FileCodeIcon}
                strokeWidth={2}
                className="size-4"
              />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5 pt-px">
              <p className="text-sm font-medium">Arquivo JSON</p>
              <p className="text-sm text-pretty text-muted-foreground">
                No formato de dump da empresa, com até{" "}
                {formatFileSize(MAX_IMPORT_FILE_BYTES)}.
              </p>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            tabIndex={-1}
            disabled={!canChooseFile}
            onChange={(event) => {
              void handleFileChange(event.target.files)
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="shrink-0"
            disabled={!canChooseFile}
            onClick={() => fileInputRef.current?.click()}
          >
            <HugeiconsIcon
              icon={FileUploadIcon}
              strokeWidth={2}
              data-icon="inline-start"
            />
            Escolher arquivo
          </Button>
        </div>

        {status.error ? (
          <p className="text-sm text-muted-foreground">
            {status.error.message}
          </p>
        ) : null}

        {fileName && errors.length === 0 && counts ? (
          <p className="truncate rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{fileName}</span>:{" "}
            {countsLabel(counts)}
          </p>
        ) : null}

        {errors.length > 0 ? (
          <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto overscroll-contain rounded-lg bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {errors.map((error, index) => (
              <li key={`${index}-${error}`}>{error}</li>
            ))}
          </ul>
        ) : null}

        <CustomAlertDialog
          open={confirmOpen}
          onOpenChange={(open) => {
            if (isImporting && !open) return
            setConfirmOpen(open)
            if (!open && !isImporting) {
              setPayload(null)
              setCounts(null)
              setFileName(null)
            }
          }}
          title="Importar dados"
          description="Esta ação cria os registros do arquivo nesta empresa. Não é possível desfazer automaticamente."
          confirmLabel="Importar"
          pendingLabel="Importando..."
          confirmVariant="default"
          isPending={isImporting}
          onConfirm={handleConfirm}
        >
          {counts ? (
            <p className="text-sm text-muted-foreground">
              Serão criados {countsLabel(counts)}.
            </p>
          ) : null}
        </CustomAlertDialog>
      </CardContent>
    </Card>
  )
}
