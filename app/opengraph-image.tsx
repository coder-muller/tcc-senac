import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"

import { siteTitle } from "@/lib/site"

export const alt = siteTitle
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

// Satori reads neither woff2 nor variable fonts, so this is a static
// wght 600 instance of CalSansUI-Variable.woff2. Rendered at build time.
const fontPath = join(process.cwd(), "app/fonts/CalSansUI-SemiBold.ttf")

// The light theme tokens from globals.css, converted from oklch.
const paper = "#f8f9fa"
const ink = "#16181b"
const muted = "#6b6f74"
const rule = "#e8eaec"

const bars = [
  [0, 0, 135, 30],
  [90, 0, 30, 75],
  [135, 30, 30, 135],
  [0, 45, 75, 30],
  [0, 90, 30, 75],
  [90, 90, 30, 75],
  [0, 135, 75, 30],
]

export default async function OpengraphImage() {
  const calSans = await readFile(fontPath)

  return new ImageResponse(
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 80,
        background: paper,
        color: ink,
        fontFamily: "Cal Sans UI",
      }}
    >
      {/* The week's columns, faint, as on the onboarding grid. */}
      <div
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          display: "flex",
        }}
      >
        {Array.from({ length: 7 }, (_, index) => (
          <div
            key={index}
            style={{
              flex: 1,
              borderLeft: index === 0 ? "none" : `1px solid ${rule}`,
            }}
          />
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <svg width="44" height="44" viewBox="0 0 165 165">
          {bars.map(([x, y, width, height]) => (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={width}
              height={height}
              rx={5}
              fill={ink}
            />
          ))}
        </svg>
        <div style={{ fontSize: 24, letterSpacing: "0.2em" }}>MOMENT</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        <div
          style={{
            fontSize: 92,
            lineHeight: 1.02,
            letterSpacing: "-0.045em",
            maxWidth: 900,
          }}
        >
          Seu negócio cabe em um calendário.
        </div>
        <div style={{ fontSize: 32, color: muted, maxWidth: 820 }}>
          Agenda, clientes e finanças no mesmo lugar.
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [{ name: "Cal Sans UI", data: calSans, weight: 600 }],
    }
  )
}
