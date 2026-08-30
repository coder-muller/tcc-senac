"use client"

import { useRef, useState } from "react"
import { FileUpIcon } from "lucide-react"
import { toast } from "sonner"

import { MAX_IMPORT_FILE_BYTES, parseOrganizationImport } from "@/lib/import"
import { formatFileSize } from "@/lib/formatters"
import {
  useImportOrganization,
  useOrganizationImportStatus,
} from "@/hooks/use-organization-import"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type ImportCounts = {
  customers: number
  events: number
  transactions: number
}

type ImportOrganizationCardProps = {
  enabled: boolean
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
          description: error.message,
        })
        setConfirmOpen(false)
      },
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Importar dados</CardTitle>
        <CardDescription>
          Importe clientes, eventos e transações a partir de um arquivo JSON no
          formato de dump da organização. Só é possível importar em uma
          organização sem clientes, eventos e transações.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {status.error ? (
          <p className="text-sm text-muted-foreground">
            {status.error.message}
          </p>
        ) : null}

        {!status.isLoading && status.data && !isEmpty ? (
          <p className="text-sm text-muted-foreground">
            Esta organização já possui clientes, eventos ou transações. A
            importação só é permitida em uma organização vazia.
          </p>
        ) : null}

        <div className="flex flex-col items-end gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            disabled={!canChooseFile}
            onChange={(event) => {
              void handleFileChange(event.target.files)
            }}
          />
          <Button
            type="button"
            size="sm"
            disabled={!canChooseFile}
            onClick={() => fileInputRef.current?.click()}
          >
            <FileUpIcon />
            Escolher arquivo JSON
          </Button>
        </div>

        {fileName && errors.length === 0 && counts ? (
          <p className="text-sm text-muted-foreground">
            {fileName}: {countsLabel(counts)}
          </p>
        ) : null}

        {errors.length > 0 ? (
          <ul className="max-h-48 overflow-y-auto text-sm text-destructive">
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
          description="Esta ação cria os registros do arquivo nesta organização. Não é possível desfazer automaticamente."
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
