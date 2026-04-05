import type { Ability, AiSettings, Phase } from './types'

export const STORAGE_KEY = 'teaching-lesson-plan:v1'

export const DEFAULT_AI_SETTINGS: AiSettings = {
  geminiApiKey: '',
  model: 'gemini-2.0-flash',
  useDevProxy: false,
}

export const PRIMARY_LEVELS = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'] as const
export const SECONDARY_LEVELS = [
  'Sec1',
  'Sec2',
  'Sec3',
  'Sec4',
  'Sec5',
] as const

export const PHASE_LABEL: Record<Phase, string> = {
  primary: 'Primary',
  secondary: 'Secondary',
}

export const ABILITY_LABEL: Record<Ability, string> = {
  high: 'High progress',
  middle: 'Middle progress',
  low: 'Low progress',
  mixed: 'Mixed ability',
}

/** Suggested split: Engage / Explore / Apply (sums to 1). */
export const PHASE_TIME_RATIOS = [0.2, 0.5, 0.3] as const

export const PHASE_KEYS = ['engage', 'explore', 'apply'] as const
export type PhaseKey = (typeof PHASE_KEYS)[number]

export const PHASE_TITLE: Record<PhaseKey, string> = {
  engage: 'Engage',
  explore: 'Explore',
  apply: 'Apply',
}

export const PHASE_HELPER: Record<PhaseKey, string> = {
  engage:
    'Hook learners, activate prior knowledge, and clarify the learning goal.',
  explore:
    'Guided inquiry, discussion, or tasks. Size group work to your class.',
  apply: 'Practice, consolidation, and an exit check aligned to your goal.',
}

export const MAX_CLASS_SIZE = 40
