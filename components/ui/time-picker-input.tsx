"use client"
import * as React from "react"

import { parseTimeValue, toTimeValue } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { HugeiconsIcon } from "@hugeicons/react"
import { Clock01Icon } from "@hugeicons/core-free-icons"

const TIME_SLOTS = Array.from({ length: 24 * 4 }, (_, index) => {
  const hours = Math.floor(index / 4)
  const minutes = (index % 4) * 15
  return toTimeValue(hours, minutes)
})

function onlyDigits(value: string) {
  return value.replace(/\D/g, "").slice(0, 4)
}

function maskDigits(digits: string) {
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}:${digits.slice(2)}`
}

function withTrailingColon(digits: string) {
  const masked = maskDigits(digits)
  if (digits.length === 2) return `${masked}:`
  return masked
}

function digitsToTime(digits: string) {
  if (digits.length !== 4) return null

  const hours = Number(digits.slice(0, 2))
  const minutes = Number(digits.slice(2))

  if (hours > 23 || minutes > 59) return null

  return toTimeValue(hours, minutes)
}

function toDisplayValue(value: string) {
  return parseTimeValue(value) ? value : ""
}

type TimePickerInputProps = {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  placeholder?: string
  className?: string
  id?: string
  name?: string
  "aria-invalid"?: boolean
  "aria-label"?: string
  "aria-describedby"?: string
  onBlur?: () => void
}

function TimePickerInput({
  value,
  onChange,
  disabled,
  placeholder = "00:00",
  className,
  id,
  name,
  "aria-invalid": ariaInvalid,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  onBlur,
}: TimePickerInputProps) {
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState(() => toDisplayValue(value))
  const [prevDisplay, setPrevDisplay] = React.useState(() =>
    toDisplayValue(value)
  )
  const inputRef = React.useRef<HTMLInputElement>(null)
  const selectedRef = React.useRef<HTMLButtonElement>(null)
  const isDeletingRef = React.useRef(false)
  const justFocusedRef = React.useRef(false)

  const display = toDisplayValue(value)

  if (display !== prevDisplay) {
    setPrevDisplay(display)
    setDraft(display)
  }

  React.useEffect(() => {
    if (!open) return
    selectedRef.current?.scrollIntoView({ block: "center" })
  }, [open, display])

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    isDeletingRef.current = event.key === "Backspace" || event.key === "Delete"
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const digits = onlyDigits(event.target.value)
    const isDeleting = isDeletingRef.current
    isDeletingRef.current = false
    setDraft(isDeleting ? maskDigits(digits) : withTrailingColon(digits))

    const parsed = digitsToTime(digits)
    if (parsed) {
      onChange(parsed)
      return
    }

    if (digits.length === 0 && value) {
      onChange("")
    }
  }

  function handleFocus(event: React.FocusEvent<HTMLInputElement>) {
    justFocusedRef.current = true
    event.currentTarget.select()
  }

  function handleMouseUp(event: React.MouseEvent<HTMLInputElement>) {
    if (justFocusedRef.current) {
      event.preventDefault()
      justFocusedRef.current = false
    }
  }

  function handleBlur() {
    justFocusedRef.current = false
    isDeletingRef.current = false
    setDraft(display)
    onBlur?.()
  }

  function handleSelect(next: string) {
    onChange(next)
    setOpen(false)
    inputRef.current?.focus()
  }

  return (
    <InputGroup className={cn("w-full", className)}>
      <InputGroupInput
        ref={inputRef}
        id={id}
        name={name}
        value={draft}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onMouseUp={handleMouseUp}
        onBlur={handleBlur}
        disabled={disabled}
        placeholder={placeholder}
        inputMode="numeric"
        autoComplete="off"
        aria-invalid={ariaInvalid}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        className="tabular-nums"
      />
      <InputGroupAddon align="inline-end">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            disabled={disabled}
            render={
              <InputGroupButton
                type="button"
                size="icon-xs"
                tabIndex={-1}
                aria-label="Abrir horários"
              />
            }
          >
            <HugeiconsIcon
              icon={Clock01Icon}
              strokeWidth={2}
              className="text-muted-foreground"
            />
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="w-32 gap-0 overflow-hidden p-1"
          >
            <div className="max-h-56 overflow-y-auto overscroll-contain">
              {TIME_SLOTS.map((slot) => {
                const selected = slot === display

                return (
                  <button
                    key={slot}
                    ref={selected ? selectedRef : undefined}
                    type="button"
                    onClick={() => handleSelect(slot)}
                    className={cn(
                      "flex h-8 w-full items-center rounded-sm px-2 font-mono text-sm tabular-nums outline-none",
                      "hover:bg-muted focus-visible:bg-muted",
                      selected && "bg-muted font-medium"
                    )}
                  >
                    {slot}
                  </button>
                )
              })}
            </div>
          </PopoverContent>
        </Popover>
      </InputGroupAddon>
    </InputGroup>
  )
}

export { TimePickerInput, TIME_SLOTS }
