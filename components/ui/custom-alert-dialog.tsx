"use client"

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react"
import { CheckIcon, CopyIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldContent, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

const COPY_FEEDBACK_MS = 2000

type CustomAlertDialogSharedProps = {
  title: string
  description?: ReactNode
  children?: ReactNode
  onConfirm: () => void
  confirmLabel: string
  cancelLabel?: string
  confirmVariant?: React.ComponentProps<typeof Button>["variant"]
  isPending?: boolean
  pendingLabel?: string
  confirmation?: string
  confirmationPlaceholder?: string
}

type CustomAlertDialogTriggerProps = CustomAlertDialogSharedProps & {
  trigger: ReactElement
  open?: never
  onOpenChange?: never
}

type CustomAlertDialogControlledProps = CustomAlertDialogSharedProps & {
  trigger?: never
  open: boolean
  onOpenChange: (open: boolean) => void
}

export type CustomAlertDialogProps =
  CustomAlertDialogTriggerProps | CustomAlertDialogControlledProps

function ConfirmationCopyBadge({
  value,
  disabled = false,
}: {
  value: string
  disabled?: boolean
}) {
  const [copied, setCopied] = useState(false)
  const timeoutRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  async function handleCopy() {
    if (disabled) return

    try {
      await navigator.clipboard.writeText(value)
    } catch {
      return
    }

    setCopied(true)
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current)
    }
    timeoutRef.current = window.setTimeout(() => {
      setCopied(false)
      timeoutRef.current = null
    }, COPY_FEEDBACK_MS)
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={disabled}
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 align-baseline text-foreground",
        "transition-colors duration-150 ease-out-strong",
        "hover:bg-muted/80 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
        "disabled:pointer-events-none disabled:opacity-50",
        "motion-reduce:transition-none"
      )}
      aria-label={copied ? "Copiado" : `Copiar ${value}`}
    >
      <span className="truncate font-medium">{value}</span>
      <span className="relative size-3.5 shrink-0" aria-hidden>
        <CopyIcon
          className={cn(
            "absolute inset-0 size-3.5 transition-[opacity,transform] duration-150 ease-out-strong",
            "motion-reduce:transition-none",
            copied
              ? "scale-90 opacity-0 motion-reduce:scale-100"
              : "scale-100 opacity-100"
          )}
        />
        <CheckIcon
          className={cn(
            "absolute inset-0 size-3.5 transition-[opacity,transform] duration-150 ease-out-strong",
            "motion-reduce:transition-none",
            copied
              ? "scale-100 opacity-100"
              : "scale-90 opacity-0 motion-reduce:scale-100"
          )}
        />
      </span>
      <span className="sr-only" aria-live="polite">
        {copied ? "Copiado" : ""}
      </span>
    </button>
  )
}

export function CustomAlertDialog(props: CustomAlertDialogProps) {
  const {
    title,
    description,
    children,
    onConfirm,
    confirmLabel,
    cancelLabel = "Cancelar",
    confirmVariant = "destructive",
    isPending = false,
    pendingLabel = "Aguarde...",
    confirmation,
    confirmationPlaceholder,
  } = props

  const inputId = useId()
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const [confirmationValue, setConfirmationValue] = useState("")

  const isControlled = !("trigger" in props)
  const open = isControlled ? props.open : uncontrolledOpen

  const requiresConfirmation = Boolean(confirmation)
  const isConfirmed =
    !requiresConfirmation ||
    confirmationValue.trim().toLowerCase() ===
      confirmation!.trim().toLowerCase()

  function handleOpenChange(
    nextOpen: boolean,
    eventDetails: { cancel: () => void }
  ) {
    if (isPending && !nextOpen) {
      eventDetails.cancel()
      return
    }

    if (!nextOpen) {
      setConfirmationValue("")
    }

    if (isControlled) {
      props.onOpenChange(nextOpen)
    } else {
      setUncontrolledOpen(nextOpen)
    }
  }

  function handleConfirm() {
    if (isPending || !isConfirmed) return
    onConfirm()
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      {"trigger" in props ? (
        <AlertDialogTrigger render={props.trigger} />
      ) : null}

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description ? (
            <AlertDialogDescription>{description}</AlertDialogDescription>
          ) : null}
        </AlertDialogHeader>

        {children}

        {confirmation ? (
          <Field>
            <FieldLabel htmlFor={inputId} className="inline-block w-full">
              Digite{" "}
              <ConfirmationCopyBadge
                key={open ? "open" : "closed"}
                value={confirmation}
                disabled={isPending}
              />{" "}
              para confirmar
            </FieldLabel>
            <FieldContent>
              <Input
                id={inputId}
                type="text"
                autoComplete="off"
                placeholder={confirmationPlaceholder ?? confirmation}
                value={confirmationValue}
                disabled={isPending}
                onChange={(event) => setConfirmationValue(event.target.value)}
              />
            </FieldContent>
          </Field>
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {cancelLabel}
          </AlertDialogCancel>
          <Button
            type="button"
            variant={confirmVariant}
            disabled={isPending || !isConfirmed}
            onClick={handleConfirm}
          >
            {isPending ? <Spinner /> : null}
            {isPending ? pendingLabel : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
