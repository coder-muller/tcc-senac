"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Camera01Icon,
  Delete02Icon,
  DiceIcon,
  Upload01Icon,
} from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { AvatarCropDialog } from "@/components/protected/avatars/avatar-crop-dialog"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useAvatarUpload } from "@/hooks/use-avatar-upload"
import {
  AVATAR_INPUT_ACCEPT,
  AvatarImageError,
  disposeAvatarSource,
  loadAvatarSource,
  type AvatarSource,
} from "@/lib/avatars/crop-image"
import type { AvatarTarget } from "@/lib/storage/avatar-policy"
import { cn } from "@/lib/utils"

/** Long enough for the dialog's exit to finish before its preview is freed. */
const DISPOSE_DELAY_MS = 600

/**
 * The avatar of a profile header made editable: the avatar itself opens the
 * file picker, a row of small actions sits under the header text (passed as
 * `children`), and a picked photo goes through the crop dialog. Everything
 * acts at once, apart from the card's own form.
 */
export function AvatarEditor({
  target,
  src,
  fallback,
  avatarClassName,
  canEdit = true,
  uploadLabel,
  allowRandomize = false,
  children,
}: {
  target: AvatarTarget
  src: string | null
  /** An `AvatarFallback` showing the initials. */
  fallback: ReactNode
  avatarClassName?: string
  canEdit?: boolean
  /** Label of the picker trigger and its action: "Alterar foto". */
  uploadLabel: string
  allowRandomize?: boolean
  /** The header text beside the avatar. */
  children: ReactNode
}) {
  // The crop dialog runs its own upload; this one only removes and rolls.
  const { remove, randomize } = useAvatarUpload(target)
  const inputRef = useRef<HTMLInputElement>(null)
  const sourceRef = useRef<AvatarSource | null>(null)
  const [source, setSource] = useState<AvatarSource | null>(null)
  const [isReading, setIsReading] = useState(false)

  const busy = isReading || remove.isPending || randomize.isPending

  useEffect(() => {
    return () => {
      if (sourceRef.current) disposeAvatarSource(sourceRef.current)
    }
  }, [])

  function openPicker() {
    inputRef.current?.click()
  }

  async function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file) return

    setIsReading(true)

    try {
      const next = await loadAvatarSource(file)

      sourceRef.current = next
      setSource(next)
    } catch (error) {
      toast.error(
        error instanceof AvatarImageError
          ? error.message
          : "Não foi possível abrir esta imagem. Envie JPEG, PNG ou WebP."
      )
    } finally {
      setIsReading(false)
    }
  }

  function closeDialog() {
    const closing = source

    sourceRef.current = null
    setSource(null)

    if (closing) {
      window.setTimeout(() => disposeAvatarSource(closing), DISPOSE_DELAY_MS)
    }
  }

  const avatar = (
    <Avatar className={avatarClassName}>
      {src ? (
        <AvatarImage
          key={src}
          src={src}
          alt=""
          className="animate-[step-fade_200ms_var(--ease-out-strong)_both]"
        />
      ) : null}
      {fallback}
    </Avatar>
  )

  return (
    <div className="flex items-center gap-4">
      {canEdit ? (
        <button
          type="button"
          onClick={openPicker}
          disabled={busy}
          aria-label={uploadLabel}
          className="group/trigger relative shrink-0 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-wait"
        >
          {avatar}
          <span
            aria-hidden
            data-busy={busy}
            className={cn(
              "absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity duration-150 ease-[ease] group-hover/trigger:opacity-100 group-focus-visible/trigger:opacity-100 data-[busy=true]:opacity-100 motion-reduce:transition-none"
            )}
          >
            {busy ? (
              <Spinner className="size-4" />
            ) : (
              <HugeiconsIcon
                icon={Camera01Icon}
                strokeWidth={2}
                className="size-4"
              />
            )}
          </span>
        </button>
      ) : (
        avatar
      )}

      <div className="flex min-w-0 flex-col gap-0.5">
        {children}

        {canEdit ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={busy}
              onClick={openPicker}
            >
              <HugeiconsIcon
                icon={Upload01Icon}
                strokeWidth={2}
                data-icon="inline-start"
              />
              {uploadLabel}
            </Button>
            {allowRandomize ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={busy}
                onClick={() => randomize.mutate()}
              >
                <HugeiconsIcon
                  icon={DiceIcon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
                Gerar logo aleatório
              </Button>
            ) : null}
            {src ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={busy}
                onClick={() => remove.mutate()}
                className="text-muted-foreground hover:text-destructive"
              >
                <HugeiconsIcon
                  icon={Delete02Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
                Remover
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {canEdit ? (
        <>
          <input
            ref={inputRef}
            type="file"
            accept={AVATAR_INPUT_ACCEPT}
            tabIndex={-1}
            aria-hidden
            className="hidden"
            onChange={onFileChange}
          />
          <AvatarCropDialog
            source={source}
            target={target}
            onClose={closeDialog}
          />
        </>
      ) : null}
    </div>
  )
}
