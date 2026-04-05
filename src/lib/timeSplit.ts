import { PHASE_TIME_RATIOS } from '../constants'

export interface PhaseMinutes {
  engage: number
  explore: number
  apply: number
}

/** Rounds so the three phases sum to total minutes. */
export function suggestedMinutesPerPhase(totalMinutes: number): PhaseMinutes {
  const t = Math.max(1, Math.round(totalMinutes))
  const raw = PHASE_TIME_RATIOS.map((r) => r * t)
  const floors = raw.map((x) => Math.floor(x))
  const remainder = t - floors.reduce((a, b) => a + b, 0)
  const frac = raw.map((x, i) => ({ i, f: x - floors[i] }))
  frac.sort((a, b) => b.f - a.f)
  for (let k = 0; k < remainder; k++) {
    floors[frac[k].i] += 1
  }
  return {
    engage: floors[0],
    explore: floors[1],
    apply: floors[2],
  }
}
