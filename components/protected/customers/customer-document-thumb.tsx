"use client"

import { DocumentTypeGlyph } from "@/lib/customers/documents"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card"

type CustomerDocumentThumbProps = {
  contentType: string
  label: string
  previewUrl?: string | null
}

export function CustomerDocumentThumb({
  contentType,
  label,
  previewUrl,
}: CustomerDocumentThumbProps) {
  const src = previewUrl || undefined

  const thumb = (
    <Avatar className="size-9 rounded-lg after:rounded-lg">
      {src ? (
        <AvatarImage src={src} alt="" loading="lazy" className="rounded-lg" />
      ) : null}
      <AvatarFallback className="rounded-lg bg-muted text-muted-foreground">
        <DocumentTypeGlyph contentType={contentType} className="size-4" />
      </AvatarFallback>
    </Avatar>
  )

  if (!src) {
    return thumb
  }

  return (
    <HoverCard>
      <HoverCardTrigger
        delay={200}
        closeDelay={100}
        render={<span className="inline-flex shrink-0" />}
      >
        {thumb}
      </HoverCardTrigger>
      <HoverCardContent
        side="right"
        align="start"
        sideOffset={8}
        className="w-56 overflow-hidden p-1"
      >
        {/* Signed R2 URLs aren't in next/image remotePatterns. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={label}
          className="max-h-52 w-full rounded-md object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
        />
      </HoverCardContent>
    </HoverCard>
  )
}
