/** Small random helpers shared by the demo seed generators. */

export function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1))
}

export function randomFloat(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

export function chance(probability: number): boolean {
  return Math.random() < probability
}

export function pick<T>(values: readonly T[]): T {
  const value = values[randomInt(0, values.length - 1)]

  if (value === undefined) {
    throw new Error("pick called with an empty list")
  }

  return value
}

/** Picks by relative weight, so common services show up more often. */
export function pickWeighted<T>(entries: readonly (readonly [T, number])[]): T {
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0)
  let threshold = Math.random() * total

  for (const [value, weight] of entries) {
    threshold -= weight

    if (threshold <= 0) return value
  }

  const last = entries[entries.length - 1]

  if (!last) {
    throw new Error("pickWeighted called with an empty list")
  }

  return last[0]
}

export function shuffle<T>(values: readonly T[]): T[] {
  const result = [...values]

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = randomInt(0, index)
    const current = result[index] as T
    result[index] = result[swap] as T
    result[swap] = current
  }

  return result
}

export function sample<T>(values: readonly T[], count: number): T[] {
  return shuffle(values).slice(0, Math.min(count, values.length))
}

/** Nudges a value by up to `spread` in either direction, e.g. 0.08 for ±8%. */
export function jitter(value: number, spread: number): number {
  return value * randomFloat(1 - spread, 1 + spread)
}
