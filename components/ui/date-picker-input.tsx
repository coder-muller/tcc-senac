"use client"
import * as React from "react"

import { parseDateValue, toDateValue } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { Calendar } from "@/components/ui/calendar"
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
import { Calendar03Icon } from "@hugeicons/core-free-icons"

function onlyDigits(value: string) {
  return value.replace(/\D/g, "").slice(0, 8)
}

function maskDigits(digits: string) {
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
}

function withTrailingSlash(digits: string) {
  const masked = maskDigits(digits)
  if (digits.length === 2 || digits.length === 4) return `${masked}/`
  return masked
}

function toDisplayValue(value: string) {
  const parsed = parseDateValue(value)
  if (!parsed) return ""

  const day = String(parsed.getDate()).padStart(2, "0")
  const month = String(parsed.getMonth() + 1).padStart(2, "0")
  return `${day}/${month}/${parsed.getFullYear()}`
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function digitsToDate(
  digits: string,
  fromDate?: Date,
  toDate?: Date,
  startMonth?: Date,
  endMonth?: Date
) {
  if (digits.length !== 8) return null

  const day = Number(digits.slice(0, 2))
  const month = Number(digits.slice(2, 4))
  const year = Number(digits.slice(4))

  const parsed = new Date(year, month - 1, day)
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null
  }

  const minDate = fromDate ?? startMonth
  const maxDate = toDate ?? endMonth
  if (minDate && parsed < startOfDay(minDate)) return null
  if (maxDate && parsed > startOfDay(maxDate)) return null

  return parsed
}

function calendarDisabled(fromDate?: Date, toDate?: Date) {
  const matchers: Array<{ before: Date } | { after: Date }> = []

  if (fromDate) {
    matchers.push({ before: startOfDay(fromDate) })
  }

  if (toDate) {
    matchers.push({ after: startOfDay(toDate) })
  }

  if (matchers.length === 0) return undefined
  if (matchers.length === 1) return matchers[0]

  return matchers
}

type DatePickerInputProps = {
  value: string
  onChange: (value: string) => void
  fromDate?: Date
  toDate?: Date
  startMonth?: Date
  endMonth?: Date
  disabled?: boolean
  placeholder?: string
  className?: string
  id?: string
  name?: string
  "aria-invalid"?: boolean
  "aria-label"?: string
  "aria-describedby"?: string
  onBlur?: () => void
  /** Fires with the calendar popover, which renders outside the input. */
  onOpenChange?: (open: boolean) => void
}

function DatePickerInput({
  value,
  onChange,
  fromDate,
  toDate,
  startMonth,
  endMonth,
  disabled,
  placeholder = "dd/mm/aaaa",
  className,
  id,
  name,
  "aria-invalid": ariaInvalid,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  onBlur,
  onOpenChange,
}: DatePickerInputProps) {
  const [open, setOpenState] = React.useState(false)

  const setOpen = React.useCallback(
    (next: boolean) => {
      setOpenState(next)
      onOpenChange?.(next)
    },
    [onOpenChange]
  )
  const [draft, setDraft] = React.useState(() => toDisplayValue(value))
  const [prevDisplay, setPrevDisplay] = React.useState(() =>
    toDisplayValue(value)
  )
  const inputRef = React.useRef<HTMLInputElement>(null)
  const isDeletingRef = React.useRef(false)
  const justFocusedRef = React.useRef(false)

  const display = toDisplayValue(value)

  if (display !== prevDisplay) {
    setPrevDisplay(display)
    setDraft(display)
  }

  const selected = parseDateValue(value) ?? undefined

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    isDeletingRef.current = event.key === "Backspace" || event.key === "Delete"
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const digits = onlyDigits(event.target.value)
    const isDeleting = isDeletingRef.current
    isDeletingRef.current = false
    setDraft(isDeleting ? maskDigits(digits) : withTrailingSlash(digits))

    const parsed = digitsToDate(digits, fromDate, toDate, startMonth, endMonth)
    if (parsed) {
      onChange(toDateValue(parsed))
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
                aria-label="Abrir calendário"
              />
            }
          >
            <HugeiconsIcon
              icon={Calendar03Icon}
              strokeWidth={2}
              className="text-muted-foreground"
            />
          </PopoverTrigger>
          <PopoverContent className="w-auto gap-0 p-0" align="start">
            <Calendar
              mode="single"
              selected={selected}
              defaultMonth={selected}
              onSelect={(date) => {
                if (!date) return
                onChange(toDateValue(date))
                setOpen(false)
                inputRef.current?.focus()
              }}
              startMonth={startMonth}
              endMonth={endMonth}
              disabled={calendarDisabled(fromDate, toDate)}
              captionLayout="dropdown"
            />
          </PopoverContent>
        </Popover>
      </InputGroupAddon>
    </InputGroup>
  )
}

export { DatePickerInput }
