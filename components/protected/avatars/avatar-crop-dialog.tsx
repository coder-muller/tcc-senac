"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Image01Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { Slider } from "@/components/ui/slider"
import { Spinner } from "@/components/ui/spinner"
import { useAvatarUpload } from "@/hooks/use-avatar-upload"
import {
  AVATAR_ZOOM_MAX,
  AVATAR_ZOOM_MIN,
  INITIAL_AVATAR_CROP,
  clampAvatarCrop,
  exportAvatarBlob,
  getImageStageSize,
  type AvatarCrop,
  type AvatarSource,
} from "@/lib/avatars/crop-image"
import type { AvatarTarget } from "@/lib/storage/avatar-policy"

const copy = {
  user: {
    title: "Ajustar foto",
    save: "Salvar foto",
    stage: "Enquadramento da foto",
  },
  organization: {
    title: "Ajustar logo",
    save: "Salvar logo",
    stage: "Enquadramento do logo",
  },
} as const

const KEY_STEP = 0.02

export function AvatarCropDialog({
  source,
  target,
  onClose,
}: {
  /** Open while there is a decoded image to crop. */
  source: AvatarSource | null
  target: AvatarTarget
  onClose: () => void
}) {
  // Closing is blocked while a save is in flight; the body reports it up.
  const [locked, setLocked] = useState(false)

  return (
    <ResponsiveDialog
      open={source !== null}
      onOpenChange={(open) => {
        if (!open && !locked) onClose()
      }}
    >
      <ResponsiveDialogContent
        className="sm:max-w-sm"
        showCloseButton={!locked}
      >
        {source ? (
          <CropBody
            key={source.url}
            source={source}
            target={target}
            onClose={onClose}
            onLockedChange={setLocked}
          />
        ) : null}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function CropBody({
  source,
  target,
  onClose,
  onLockedChange,
}: {
  source: AvatarSource
  target: AvatarTarget
  onClose: () => void
  onLockedChange: (locked: boolean) => void
}) {
  const text = copy[target]
  const { upload } = useAvatarUpload(target)
  const [crop, setCrop] = useState<AvatarCrop>(INITIAL_AVATAR_CROP)
  const [stageSize, setStageSize] = useState(0)
  const [isSaving, setIsSaving] = useState(false)
  const [progress, setProgress] = useState(0)

  const stageRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<AbortController | null>(null)
  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null)
  const savingRef = useRef(false)

  const update = useCallback(
    (change: (current: AvatarCrop) => AvatarCrop) => {
      setCrop((current) => clampAvatarCrop(source, change(current)))
    },
    [source]
  )

  useEffect(() => {
    savingRef.current = isSaving
    onLockedChange(isSaving)
  }, [isSaving, onLockedChange])

  useEffect(() => {
    return () => {
      controllerRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    const stage = stageRef.current

    if (!stage) return

    const observer = new ResizeObserver(([entry]) => {
      if (entry) setStageSize(entry.contentRect.width)
    })
    observer.observe(stage)

    return () => observer.disconnect()
  }, [])

  // React registers wheel listeners as passive, which cannot stop the page
  // from scrolling behind the stage.
  useEffect(() => {
    const stage = stageRef.current

    if (!stage) return

    function onWheel(event: WheelEvent) {
      event.preventDefault()
      if (savingRef.current) return
      update((current) => ({
        ...current,
        zoom: current.zoom * Math.exp(-event.deltaY * 0.0015),
      }))
    }

    stage.addEventListener("wheel", onWheel, { passive: false })

    return () => stage.removeEventListener("wheel", onWheel)
  }, [update])

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (isSaving) return

    event.currentTarget.setPointerCapture(event.pointerId)
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    })

    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()]

      pinchRef.current = {
        distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        zoom: crop.zoom,
      }
    }
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const pointers = pointersRef.current
    const previous = pointers.get(event.pointerId)

    if (isSaving || !previous || stageSize === 0) return

    const next = { x: event.clientX, y: event.clientY }
    pointers.set(event.pointerId, next)

    if (pointers.size >= 2 && pinchRef.current) {
      const [a, b] = [...pointers.values()]
      const { distance, zoom } = pinchRef.current
      const ratio = Math.hypot(a.x - b.x, a.y - b.y) / distance

      // The midpoint moves by half of this pointer's own movement.
      update((current) => ({
        zoom: zoom * ratio,
        x: current.x + (next.x - previous.x) / 2 / stageSize,
        y: current.y + (next.y - previous.y) / 2 / stageSize,
      }))
      return
    }

    update((current) => ({
      ...current,
      x: current.x + (next.x - previous.x) / stageSize,
      y: current.y + (next.y - previous.y) / stageSize,
    }))
  }

  function onPointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    pointersRef.current.delete(event.pointerId)
    pinchRef.current = null

    // One finger left after a pinch keeps panning from where it is.
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (isSaving) return

    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    }
    const move = moves[event.key]

    if (move) {
      event.preventDefault()
      update((current) => ({
        ...current,
        x: current.x + move[0],
        y: current.y + move[1],
      }))
      return
    }

    if (event.key === "+" || event.key === "=" || event.key === "-") {
      event.preventDefault()
      update((current) => ({
        ...current,
        zoom: current.zoom + (event.key === "-" ? -0.1 : 0.1),
      }))
    }
  }

  async function save() {
    const controller = new AbortController()
    controllerRef.current = controller
    setProgress(0)
    setIsSaving(true)

    let blob: Blob

    try {
      blob = await exportAvatarBlob(source, crop)
    } catch (error) {
      controllerRef.current = null
      setIsSaving(false)
      toast.error("Não foi possível preparar a imagem", {
        description:
          error instanceof Error ? error.message : "Tente outra foto.",
      })
      return
    }

    try {
      await upload.mutateAsync({
        blob,
        onProgress: setProgress,
        signal: controller.signal,
      })
      onLockedChange(false)
      onClose()
    } catch {
      // Failures are toasted by the hook, and a cancel needs no toast.
    } finally {
      controllerRef.current = null
      setIsSaving(false)
    }
  }

  const imageSize = getImageStageSize(source, crop.zoom)
  // Once the PUT is done only finalizing is left, and that cannot be aborted.
  const finalizing = isSaving && progress >= 100
  const saveLabel =
    isSaving && progress > 0 && progress < 100
      ? `Enviando ${progress}%`
      : isSaving
        ? "Salvando…"
        : text.save

  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{text.title}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>
          Arraste para enquadrar e use o zoom para aproximar.
        </ResponsiveDialogDescription>
      </ResponsiveDialogHeader>

      <div className="flex flex-col gap-5">
        <div
          ref={stageRef}
          role="group"
          aria-label={text.stage}
          aria-describedby="avatar-stage-hint"
          data-base-ui-swipe-ignore=""
          tabIndex={isSaving ? -1 : 0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={onPointerEnd}
          onKeyDown={onKeyDown}
          className="relative mx-auto aspect-square w-full max-w-72 cursor-grab touch-none overflow-hidden rounded-xl bg-muted outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing data-[saving=true]:pointer-events-none"
          data-saving={isSaving}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a local object URL */}
          <img
            src={source.url}
            alt=""
            draggable={false}
            className="pointer-events-none absolute top-1/2 left-1/2 max-w-none"
            style={{
              width: `${imageSize.width * 100}%`,
              height: `${imageSize.height * 100}%`,
              transform: `translate(calc(-50% + ${crop.x * stageSize}px), calc(-50% + ${crop.y * stageSize}px))`,
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_100vmax_rgb(0_0_0/0.5)] ring-1 ring-white/70 ring-inset"
          />
        </div>
        <p id="avatar-stage-hint" className="sr-only">
          Use as setas para mover e + ou − para ampliar.
        </p>

        <div className="flex items-center gap-3 text-muted-foreground">
          <HugeiconsIcon
            icon={Image01Icon}
            strokeWidth={2}
            className="size-3.5 shrink-0"
            aria-hidden
          />
          <Slider
            aria-label="Zoom"
            min={AVATAR_ZOOM_MIN}
            max={AVATAR_ZOOM_MAX}
            step={0.01}
            value={crop.zoom}
            disabled={isSaving}
            onValueChange={(value) => {
              update((current) => ({ ...current, zoom: value }))
            }}
          />
          <HugeiconsIcon
            icon={Image01Icon}
            strokeWidth={2}
            className="size-5 shrink-0"
            aria-hidden
          />
        </div>
      </div>

      <ResponsiveDialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={finalizing}
          onClick={() => {
            if (isSaving) controllerRef.current?.abort()
            else onClose()
          }}
        >
          {isSaving ? "Cancelar envio" : "Cancelar"}
        </Button>
        <Button
          type="button"
          disabled={isSaving}
          aria-busy={isSaving}
          onClick={save}
          className="tabular-nums"
        >
          {isSaving ? <Spinner data-icon="inline-start" /> : null}
          {saveLabel}
        </Button>
      </ResponsiveDialogFooter>
    </>
  )
}
