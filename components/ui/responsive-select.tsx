"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon, Tick02Icon } from "@hugeicons/core-free-icons"

import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  selectTriggerClassName,
} from "@/components/ui/select"

type ResponsiveSelectItem<Value extends string> = {
  value: Value
  label: string
}

type ResponsiveSelectProps<Value extends string> = {
  items: readonly ResponsiveSelectItem<Value>[]
  value: Value
  onValueChange: (value: Value) => void
  /** Heads the sheet on a phone; the field's own label. */
  title: string
  id?: string
  disabled?: boolean
  className?: string
  "aria-invalid"?: boolean
}

/**
 * A select under its field on a desktop, a sheet of options on a phone, where
 * each one is a row tall enough to tap and the list never hides behind the
 * keyboard.
 */
function ResponsiveSelect<Value extends string>({
  items,
  value,
  onValueChange,
  title,
  id,
  disabled,
  className,
  "aria-invalid": ariaInvalid,
}: ResponsiveSelectProps<Value>) {
  const isMobile = useIsMobile()
  const [open, setOpen] = React.useState(false)

  if (!isMobile) {
    return (
      <Select
        items={items}
        value={value}
        onValueChange={(next) => {
          if (next !== null) onValueChange(next as Value)
        }}
        disabled={disabled}
      >
        <SelectTrigger id={id} className={className} aria-invalid={ariaInvalid}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          <SelectGroup>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    )
  }

  const selected = items.find((item) => item.value === value)

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        id={id}
        disabled={disabled}
        data-slot="select-trigger"
        data-size="default"
        data-placeholder={selected ? undefined : ""}
        aria-invalid={ariaInvalid}
        className={cn(selectTriggerClassName, className)}
      >
        <span data-slot="select-value" className="flex flex-1 text-left">
          {selected?.label}
        </span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          strokeWidth={2}
          className="pointer-events-none size-4 text-muted-foreground"
        />
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
        </DrawerHeader>
        <div
          role="radiogroup"
          aria-label={title}
          className="flex min-h-0 flex-col gap-0.5 overflow-y-auto overscroll-contain px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          {items.map((item) => {
            const isSelected = item.value === value

            return (
              <DrawerClose
                key={item.value}
                role="radio"
                aria-checked={isSelected}
                onClick={() => onValueChange(item.value)}
                className={cn(
                  "flex h-12 w-full shrink-0 items-center justify-between gap-3 rounded-xl px-3 text-left text-base outline-none",
                  "transition-[background-color,scale] duration-150 ease-out-strong focus-visible:bg-muted active:scale-[0.98] active:bg-muted motion-reduce:active:scale-100",
                  isSelected && "font-medium"
                )}
              >
                <span className="truncate">{item.label}</span>
                <HugeiconsIcon
                  icon={Tick02Icon}
                  strokeWidth={2}
                  className={cn(
                    "size-5 shrink-0 text-foreground transition-opacity duration-150",
                    isSelected ? "opacity-100" : "opacity-0"
                  )}
                />
              </DrawerClose>
            )
          })}
        </div>
      </DrawerContent>
    </Drawer>
  )
}

export { ResponsiveSelect, type ResponsiveSelectItem }
