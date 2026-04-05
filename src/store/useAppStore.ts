import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_AI_SETTINGS, STORAGE_KEY } from '../constants'
import { newStudentSlide, normalizeStudentSlides } from '../lib/studentSlides'
import type {
  AiSettings,
  Lesson,
  LessonContextOverride,
  TeacherProfile,
} from '../types'

function emptyPhase() {
  return { html: '<p></p>', teacherNotes: '' }
}

function newLesson(): Lesson {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    title: 'Untitled lesson',
    topicHint: '',
    createdAt: now,
    updatedAt: now,
    durationMinutes: 60,
    scope: 'useProfileDefaults',
    customOverrides: null,
    engage: emptyPhase(),
    explore: emptyPhase(),
    apply: emptyPhase(),
    studentSlides: [newStudentSlide({ title: 'Slide 1' })],
  }
}

/** Migrate persisted aiSettings from older OpenAI-shaped or partial keys. */
function normalizeAiSettings(raw: unknown): AiSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_AI_SETTINGS }
  }
  const o = raw as Record<string, unknown>
  const geminiApiKey =
    typeof o.geminiApiKey === 'string'
      ? o.geminiApiKey
      : typeof o.apiKey === 'string'
        ? o.apiKey
        : ''
  let model = typeof o.model === 'string' ? o.model : DEFAULT_AI_SETTINGS.model
  if (model.startsWith('gpt')) {
    model = DEFAULT_AI_SETTINGS.model
  }
  return {
    geminiApiKey,
    model,
    useDevProxy: !!o.useDevProxy,
  }
}

interface AppStore {
  schemaVersion: 4
  profile: TeacherProfile | null
  lessons: Lesson[]
  aiSettings: AiSettings
  setProfile: (p: TeacherProfile) => void
  clearProfile: () => void
  setAiSettings: (patch: Partial<AiSettings>) => void
  addLesson: () => string
  updateLesson: (id: string, patch: Partial<Lesson>) => void
  deleteLesson: (id: string) => void
  duplicateLesson: (id: string) => string | null
  getLesson: (id: string) => Lesson | undefined
}

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      schemaVersion: 4,
      profile: null,
      lessons: [],
      aiSettings: { ...DEFAULT_AI_SETTINGS },

      setProfile: (profile) => set({ profile }),

      clearProfile: () => set({ profile: null }),

      setAiSettings: (patch) =>
        set((s) => ({
          aiSettings: { ...s.aiSettings, ...patch },
        })),

      addLesson: () => {
        const lesson = newLesson()
        set((s) => ({ lessons: [lesson, ...s.lessons] }))
        return lesson.id
      },

      updateLesson: (id, patch) =>
        set((s) => ({
          lessons: s.lessons.map((l) =>
            l.id === id
              ? {
                  ...l,
                  ...patch,
                  updatedAt: new Date().toISOString(),
                }
              : l,
          ),
        })),

      deleteLesson: (id) =>
        set((s) => ({
          lessons: s.lessons.filter((l) => l.id !== id),
        })),

      duplicateLesson: (id) => {
        const src = get().lessons.find((l) => l.id === id)
        if (!src) return null
        const now = new Date().toISOString()
        const copy: Lesson = {
          ...src,
          id: crypto.randomUUID(),
          title: `${src.title} (copy)`,
          createdAt: now,
          updatedAt: now,
          studentSlides: src.studentSlides.map((s) => ({
            ...s,
            id: crypto.randomUUID(),
          })),
        }
        set((s) => ({ lessons: [copy, ...s.lessons] }))
        return copy.id
      },

      getLesson: (id) => get().lessons.find((l) => l.id === id),
    }),
    {
      name: STORAGE_KEY,
      version: 4,
      migrate: (persisted, version) => {
        if (!persisted || typeof persisted !== 'object') return persisted
        const p = persisted as Record<string, unknown>
        const lessonsRaw = p.lessons
        const lessons: Lesson[] = Array.isArray(lessonsRaw)
          ? (lessonsRaw as Partial<Lesson>[]).map((l) => {
              const topicHint =
                typeof l.topicHint === 'string' ? l.topicHint : ''
              const base = { ...l, topicHint } as Lesson
              return {
                ...base,
                studentSlides: normalizeStudentSlides(base),
              }
            })
          : []

        if (version < 2) {
          return {
            ...p,
            schemaVersion: 4,
            lessons,
            aiSettings: { ...DEFAULT_AI_SETTINGS },
          }
        }

        const aiSettings = normalizeAiSettings(p.aiSettings)

        if (version < 3) {
          return {
            ...p,
            schemaVersion: 4,
            lessons,
            aiSettings,
          }
        }

        if (version < 4) {
          return {
            ...p,
            schemaVersion: 4,
            lessons,
            aiSettings: {
              ...DEFAULT_AI_SETTINGS,
              ...aiSettings,
            },
          }
        }

        return {
          ...p,
          schemaVersion: 4,
          lessons,
          aiSettings: {
            ...DEFAULT_AI_SETTINGS,
            ...aiSettings,
          },
        }
      },
      partialize: (s) => ({
        schemaVersion: s.schemaVersion,
        profile: s.profile,
        lessons: s.lessons,
        aiSettings: s.aiSettings,
      }),
    },
  ),
)

export function defaultCustomOverride(
  profile: TeacherProfile,
): LessonContextOverride {
  return {
    phase: profile.phase,
    level: profile.level,
    classSize: profile.classSize,
    ability: profile.ability,
  }
}
