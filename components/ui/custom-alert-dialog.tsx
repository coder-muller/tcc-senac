"use client"

import {
  useCallback,
  useId,
  useState,
  type ReactElement,
  type ReactNode,
} from "react"

import { useHotkey } from "@/hooks/use-hotkey"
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
import { CopyValue } from "@/components/ui/copy-value"
import { Field, FieldContent, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { Spinner } from "@/components/ui/spinner"

type CustomAlertDialogSharedProps = {
  title: string
  description?: ReactNode
  children?: ReactNode
  isPending?: boolean
  pendingLabel?: string
} & (
  | {
      tone?: "destructive"
      onConfirm: () => void
      confirmLabel: string
      cancelLabel?: string
      confirmVariant?: React.ComponentProps<typeof Button>["variant"]
      confirmation?: string
      confirmationPlaceholder?: string
    }
  | {
      tone: "acknowledge"
      acknowledgeLabel?: string
    }
)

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

export function CustomAlertDialog(props: CustomAlertDialogProps) {
  const isAcknowledge = props.tone === "acknowledge"

  const {
    title,
    description,
    children,
    isPending = false,
    pendingLabel = "Aguarde...",
  } = props

  const onConfirm = isAcknowledge ? undefined : props.onConfirm
  const confirmation = isAcknowledge ? undefined : props.confirmation
  const confirmationPlaceholder = isAcknowledge
    ? undefined
    : props.confirmationPlaceholder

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

  const isConfirmDisabled = isPending || !isConfirmed

  const handleConfirm = useCallback(() => {
    if (isAcknowledge || isConfirmDisabled || !onConfirm) return
    onConfirm()
  }, [isAcknowledge, isConfirmDisabled, onConfirm])

  useHotkey({
    key: "Enter",
    mod: true,
    handler: handleConfirm,
    enabled: open && !isAcknowledge && !isConfirmDisabled,
    ignoreWhenTyping: false,
    ignoreWhenOverlay: false,
  })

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
              <CopyValue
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
          {isAcknowledge ? (
            <AlertDialogCancel disabled={isPending} variant="default">
              {isPending ? <Spinner /> : null}
              {isPending ? pendingLabel : (props.acknowledgeLabel ?? "Entendi")}
            </AlertDialogCancel>
          ) : (
            <>
              <AlertDialogCancel disabled={isPending}>
                {props.cancelLabel ?? "Cancelar"}
              </AlertDialogCancel>
              <Button
                type="button"
                variant={props.confirmVariant ?? "destructive"}
                disabled={isConfirmDisabled}
                onClick={handleConfirm}
                aria-keyshortcuts="Meta+Enter Control+Enter"
              >
                {isPending ? <Spinner /> : null}
                {isPending ? pendingLabel : props.confirmLabel}
                {isPending ? null : (
                  <ShortcutKbd keys={["mod", "enter"]} data-icon="inline-end" />
                )}
              </Button>
            </>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
