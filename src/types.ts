export type Phase = 'primary' | 'secondary'

export type Ability = 'high' | 'middle' | 'low' | 'mixed'

export type LessonScope = 'useProfileDefaults' | 'custom'

export interface TeacherProfile {
  phase: Phase
  /** e.g. P1–P6 or Sec1–Sec5 */
  level: string
  classSize: number
  ability: Ability
}

export interface LessonContextOverride {
  phase: Phase
  level: string
  classSize: number
  ability: Ability
}

export interface PhaseContent {
  html: string
  teacherNotes: string
}

/** One projected slide for students (separate from the E/E/A lesson plan). */
export interface StudentSlide {
  id: string
  title: string
  html: string
  /** Optional speak / timing notes for Present mode */
  presenterNotes: string
}

export interface Lesson {
  id: string
  title: string
  /** Optional focus (e.g. subject, learning objective) for AI draft generation */
  topicHint: string
  createdAt: string
  updatedAt: string
  durationMinutes: number
  scope: LessonScope
  customOverrides: LessonContextOverride | null
  /** Teacher-facing Engage / Explore / Apply plan (not shown as the slide deck to students). */
  engage: PhaseContent
  explore: PhaseContent
  apply: PhaseContent
  /** Student-facing HTML slides for projection and export (order = deck order). */
  studentSlides: StudentSlide[]
}

/** Google Gemini API — key via Profile or dev proxy + env-enc / .env.local */
export interface AiSettings {
  /** Browser-only fallback; prefer dev proxy + GEMINI_API_KEY in encrypted .env.enc */
  geminiApiKey: string
  /** e.g. gemini-2.0-flash, gemini-1.5-flash */
  model: string
  /** In dev, POST via Vite proxy so the key never touches the browser (use env-enc for GEMINI_API_KEY) */
  useDevProxy: boolean
}

export interface AppPersistedState {
  schemaVersion: 4
  profile: TeacherProfile | null
  lessons: Lesson[]
  aiSettings: AiSettings
}
