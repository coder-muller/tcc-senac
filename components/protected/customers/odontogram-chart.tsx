"use client"

import { cn } from "@/lib/utils"
import {
  LOWER_SLOTS,
  MIDLINE_AFTER_INDEX,
  UPPER_SLOTS,
  formatOdontogramTarget,
  type FdiNumber,
  type OdontogramSlot,
  type ToothArch,
  type ToothSurface,
} from "@/lib/odontogram"
import type { OdontogramMark } from "@/server/customers/customer-history-schema"

import { OdontogramGlyph } from "./odontogram-glyph"
import { OdontogramSurfaces } from "./odontogram-surfaces"

export type OdontogramChartSelection = {
  toothFdi: FdiNumber
  surface: ToothSurface | null
}

type OdontogramChartProps = {
  marksByTooth: Map<string, OdontogramMark>
  selection: OdontogramChartSelection | null
  onSelect: (selection: OdontogramChartSelection) => void
}

function slotActiveFdi(
  slot: OdontogramSlot,
  selection: OdontogramChartSelection | null
): FdiNumber {
  if (!selection) return slot.permanentFdi
  if (selection.toothFdi === slot.deciduousFdi) return slot.deciduousFdi
  if (selection.toothFdi === slot.permanentFdi) return slot.permanentFdi
  return slot.permanentFdi
}

function WholeToothButton({
  fdi,
  selected,
  marked,
  onSelect,
}: {
  fdi: FdiNumber
  selected: boolean
  marked: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${formatOdontogramTarget(fdi)}, dente inteiro`}
      className={cn(
        "size-3.5 rounded-[3px] border transition-colors duration-150",
        selected
          ? "border-foreground bg-foreground"
          : marked
            ? "border-foreground/40 bg-foreground/20"
            : "border-foreground/25 bg-background hover:border-foreground/50"
      )}
      onClick={onSelect}
    />
  )
}

function ToothNumber({
  fdi,
  selected,
  marked,
  muted,
  onSelect,
}: {
  fdi: FdiNumber
  selected: boolean
  marked: boolean
  muted?: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={formatOdontogramTarget(fdi)}
      className={cn(
        "rounded-sm px-0.5 font-heading text-[11px] leading-none tabular-nums transition-colors duration-150",
        selected
          ? "font-semibold text-foreground"
          : marked
            ? "font-medium text-foreground"
            : muted
              ? "text-muted-foreground/70 hover:text-foreground"
              : "text-muted-foreground hover:text-foreground"
      )}
      onClick={onSelect}
    >
      {fdi}
    </button>
  )
}

function ChartSlot({
  slot,
  arch,
  marksByTooth,
  selection,
  onSelect,
}: {
  slot: OdontogramSlot
  arch: ToothArch
  marksByTooth: Map<string, OdontogramMark>
  selection: OdontogramChartSelection | null
  onSelect: (selection: OdontogramChartSelection) => void
}) {
  const activeFdi = slotActiveFdi(slot, selection)
  const activeMark = marksByTooth.get(activeFdi)
  const permanentSelected = selection?.toothFdi === slot.permanentFdi
  const deciduousSelected = selection?.toothFdi === slot.deciduousFdi
  const selected = permanentSelected || deciduousSelected
  const permanentMarked = Boolean(
    marksByTooth.get(slot.permanentFdi)?.noteCount
  )
  const deciduousMarked = Boolean(
    slot.deciduousFdi && marksByTooth.get(slot.deciduousFdi)?.noteCount
  )
  const glyphMarked = Boolean(activeMark?.noteCount)

  const numbers = (
    <div className="flex min-h-7 flex-col items-center justify-center gap-0.5">
      {arch === "upper" ? (
        <>
          <ToothNumber
            fdi={slot.permanentFdi}
            selected={permanentSelected && !selection?.surface}
            marked={permanentMarked}
            onSelect={() =>
              onSelect({ toothFdi: slot.permanentFdi, surface: null })
            }
          />
          {slot.deciduousFdi ? (
            <ToothNumber
              fdi={slot.deciduousFdi}
              selected={Boolean(deciduousSelected && !selection?.surface)}
              marked={deciduousMarked}
              muted
              onSelect={() =>
                onSelect({ toothFdi: slot.deciduousFdi!, surface: null })
              }
            />
          ) : null}
        </>
      ) : (
        <>
          {slot.deciduousFdi ? (
            <ToothNumber
              fdi={slot.deciduousFdi}
              selected={Boolean(deciduousSelected && !selection?.surface)}
              marked={deciduousMarked}
              muted
              onSelect={() =>
                onSelect({ toothFdi: slot.deciduousFdi!, surface: null })
              }
            />
          ) : null}
          <ToothNumber
            fdi={slot.permanentFdi}
            selected={permanentSelected && !selection?.surface}
            marked={permanentMarked}
            onSelect={() =>
              onSelect({ toothFdi: slot.permanentFdi, surface: null })
            }
          />
        </>
      )}
    </div>
  )

  const box = (
    <WholeToothButton
      fdi={activeFdi}
      selected={selected && selection?.surface == null}
      marked={Boolean(activeMark?.hasWholeTooth)}
      onSelect={() => onSelect({ toothFdi: activeFdi, surface: null })}
    />
  )

  const glyph = (
    <button
      type="button"
      aria-label={formatOdontogramTarget(activeFdi)}
      aria-pressed={selected && selection?.surface == null}
      className={cn(
        "rounded-md px-0.5 py-0.5 transition-colors duration-150",
        selected && "bg-muted/80"
      )}
      onClick={() => onSelect({ toothFdi: activeFdi, surface: null })}
    >
      <OdontogramGlyph
        fdi={activeFdi}
        arch={arch}
        marked={glyphMarked}
        selected={selected}
      />
    </button>
  )

  const surfaces = (
    <OdontogramSurfaces
      fdi={activeFdi}
      arch={arch}
      markedSurfaces={activeMark?.surfaces ?? []}
      selectedSurface={selected ? (selection?.surface ?? null) : null}
      selected={selected}
      onSelect={(surface) => onSelect({ toothFdi: activeFdi, surface })}
    />
  )

  return (
    <div className="flex flex-col items-center gap-1.5">
      {arch === "upper" ? (
        <>
          {box}
          {numbers}
          {glyph}
          {surfaces}
        </>
      ) : (
        <>
          {surfaces}
          {glyph}
          {numbers}
          {box}
        </>
      )}
    </div>
  )
}

function ChartArch({
  slots,
  arch,
  marksByTooth,
  selection,
  onSelect,
}: {
  slots: OdontogramSlot[]
  arch: ToothArch
  marksByTooth: Map<string, OdontogramMark>
  selection: OdontogramChartSelection | null
  onSelect: (selection: OdontogramChartSelection) => void
}) {
  return (
    <div className="grid w-max grid-cols-[repeat(8,2.85rem)_0.75rem_repeat(8,2.85rem)] items-start justify-items-center">
      {slots.map((slot, index) => (
        <div
          key={slot.permanentFdi}
          className={
            index === MIDLINE_AFTER_INDEX + 1 ? "col-start-10" : undefined
          }
        >
          <ChartSlot
            slot={slot}
            arch={arch}
            marksByTooth={marksByTooth}
            selection={selection}
            onSelect={onSelect}
          />
        </div>
      ))}
    </div>
  )
}

export function OdontogramChart({
  marksByTooth,
  selection,
  onSelect,
}: OdontogramChartProps) {
  return (
    <div className="-mx-1 [scrollbar-width:thin] overflow-x-auto px-1">
      <div className="flex min-w-max flex-col items-center gap-2 py-1">
        <ChartArch
          slots={UPPER_SLOTS}
          arch="upper"
          marksByTooth={marksByTooth}
          selection={selection}
          onSelect={onSelect}
        />
        <ChartArch
          slots={LOWER_SLOTS}
          arch="lower"
          marksByTooth={marksByTooth}
          selection={selection}
          onSelect={onSelect}
        />
      </div>
    </div>
  )
}
