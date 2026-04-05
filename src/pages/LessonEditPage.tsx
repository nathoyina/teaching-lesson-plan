import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import {
  ABILITY_LABEL,
  MAX_CLASS_SIZE,
  PHASE_HELPER,
  PHASE_KEYS,
  PHASE_LABEL,
  PHASE_TITLE,
  PRIMARY_LEVELS,
  SECONDARY_LEVELS,
} from '../constants'
import { RichEditor } from '../components/RichEditor'
import { SlideDeck } from '../components/SlideDeck'
import { StudentSlidesEditor } from '../components/StudentSlidesEditor'
import { buildStandaloneHtml, downloadHtmlFile } from '../lib/exportHtml'
import { htmlPlainLength } from '../lib/htmlPlainLength'
import { generateLessonDraft } from '../lib/llm/generateLessonDraft'
import { resolveLessonContext, formatContextLine } from '../lib/resolveContext'
import { suggestedMinutesPerPhase } from '../lib/timeSplit'
import { defaultCustomOverride, useAppStore } from '../store/useAppStore'
import type { Ability, LessonScope, Phase, PhaseContent } from '../types'

function slugFilename(title: string) {
  const s = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return s || 'lesson'
}

export function LessonEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const profile = useAppStore((s) => s.profile)
  const lesson = useAppStore((s) => s.lessons.find((l) => l.id === id))
  const updateLesson = useAppStore((s) => s.updateLesson)
  const aiSettings = useAppStore((s) => s.aiSettings)

  const [previewIndex, setPreviewIndex] = useState(0)
  const [genLoading, setGenLoading] = useState(false)
  const [genError, setGenError] = useState<string | null>(null)
  const [genImageWarnings, setGenImageWarnings] = useState<string[]>([])

  const context = useMemo(
    () => (lesson && profile ? resolveLessonContext(lesson, profile) : null),
    [lesson, profile],
  )

  const metaLine = context ? formatContextLine(context) : null

  const phaseMinutes = lesson
    ? suggestedMinutesPerPhase(lesson.durationMinutes)
    : null

  const deckSlides = useMemo(() => {
    if (!lesson) return []
    return lesson.studentSlides.map((s) => ({
      id: s.id,
      title: s.title,
      html: s.html,
    }))
  }, [lesson])

  const hasSubstantialDraft = useCallback(() => {
    if (!lesson) return false
    const planHeavy = PHASE_KEYS.some(
      (k) => htmlPlainLength(lesson[k].html) > 40,
    )
    const deckHeavy = lesson.studentSlides.some(
      (s) => htmlPlainLength(s.html) > 20,
    )
    return planHeavy || deckHeavy
  }, [lesson])

  useEffect(() => {
    if (!lesson?.studentSlides.length) return
    setPreviewIndex((i) =>
      Math.min(i, Math.max(0, lesson.studentSlides.length - 1)),
    )
  }, [lesson?.studentSlides.length, lesson?.id])

  if (!profile) {
    return <Navigate to="/onboarding" replace />
  }

  if (!lesson || !id) {
    return <Navigate to="/lessons" replace />
  }

  const patchPhase = (key: (typeof PHASE_KEYS)[number], content: PhaseContent) => {
    updateLesson(id, { [key]: content })
  }

  const setScope = (scope: LessonScope) => {
    if (scope === 'custom') {
      updateLesson(id, {
        scope: 'custom',
        customOverrides: lesson.customOverrides ?? defaultCustomOverride(profile),
      })
    } else {
      updateLesson(id, { scope: 'useProfileDefaults', customOverrides: null })
    }
  }

  const custom = lesson.customOverrides ?? defaultCustomOverride(profile)
  const classSizeForHints =
    lesson.scope === 'custom' ? custom.classSize : profile.classSize

  const setCustom = (partial: Partial<typeof custom>) => {
    updateLesson(id, {
      customOverrides: { ...custom, ...partial },
    })
  }

  const handlePhaseChange = (phase: Phase) => {
    const levels = phase === 'primary' ? PRIMARY_LEVELS : SECONDARY_LEVELS
    const nextLevel = (levels as readonly string[]).includes(custom.level)
      ? custom.level
      : levels[0]
    setCustom({ phase, level: nextLevel })
  }

  const exportLesson = () => {
    const html = buildStandaloneHtml(lesson, context)
    downloadHtmlFile(`${slugFilename(lesson.title)}.html`, html)
  }

  const handleGenerateAi = async () => {
    if (!context) return
    if (hasSubstantialDraft()) {
      const ok = window.confirm(
        'Replace the lesson plan (Engage / Explore / Apply) and student slides with a new AI draft?',
      )
      if (!ok) return
    }
    setGenError(null)
    setGenImageWarnings([])
    setGenLoading(true)
    try {
      const pm = suggestedMinutesPerPhase(lesson.durationMinutes)
      const draft = await generateLessonDraft({
        ai: aiSettings,
        lessonTitle: lesson.title,
        topicHint: lesson.topicHint,
        durationMinutes: lesson.durationMinutes,
        phaseMinutes: pm,
        contextLine: formatContextLine(context),
      })
      setGenImageWarnings(draft.imageGenerationWarnings ?? [])
      updateLesson(id, {
        engage: draft.engage,
        explore: draft.explore,
        apply: draft.apply,
        studentSlides: draft.studentSlides,
      })
    } catch (e) {
      setGenError(e instanceof Error ? e.message : 'Generation failed')
    } finally {
      setGenLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2">
          <label className="text-sm font-medium text-slate-400" htmlFor="title">
            Lesson title
          </label>
          <input
            id="title"
            className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-lg font-medium text-slate-100"
            value={lesson.title}
            onChange={(e) => updateLesson(id, { title: e.target.value })}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
            onClick={exportLesson}
          >
            Export student HTML
          </button>
          <Link
            to={`/lessons/${id}/present`}
            className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-medium text-white hover:bg-sky-500"
          >
            Present
          </Link>
        </div>
      </div>

      <section className="rounded-xl border border-violet-900/50 bg-violet-950/20 p-4">
        <h2 className="text-lg font-semibold text-violet-200">AI draft (Gemini)</h2>
        <p className="mt-1 text-sm text-slate-400">
          Generates a lesson plan (your voice as presenter) and a separate slide deck — slides stay
          lean; verbal and physical activities stay in the plan. Images on slides when useful. Configure
          the API under{' '}
          <Link to="/settings" className="text-sky-400 hover:text-sky-300">
            Profile → AI
          </Link>
          . Prefer <strong className="text-slate-300">dev proxy + env-enc</strong> for keys.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <label className="text-sm font-medium text-slate-300" htmlFor="topic-hint">
              Topic / learning focus (optional)
            </label>
            <textarea
              id="topic-hint"
              rows={2}
              className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100"
              placeholder="e.g. Fractions as part of a whole — MOE syllabus outcome …"
              value={lesson.topicHint}
              onChange={(e) => updateLesson(id, { topicHint: e.target.value })}
            />
          </div>
          <button
            type="button"
            disabled={genLoading}
            className="shrink-0 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-60"
            onClick={() => void handleGenerateAi()}
          >
            {genLoading ? 'Generating…' : 'Generate draft with AI'}
          </button>
        </div>
        {genError ? (
          <p className="mt-3 text-sm text-red-400" role="alert">
            {genError}
          </p>
        ) : null}
        {genImageWarnings.length > 0 ? (
          <div
            className="mt-3 rounded-lg border border-amber-800/80 bg-amber-950/40 px-3 py-2 text-sm text-amber-100/95"
            role="status"
          >
            <p className="font-medium text-amber-200">AI images</p>
            <ul className="mt-1 list-inside list-disc space-y-1 text-amber-100/90">
              {genImageWarnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-amber-200/80">
              Imagen uses the same API key as Gemini. In local dev, enable{' '}
              <strong className="text-amber-100/90">Use dev server proxy</strong> and set{' '}
              <code className="text-amber-200/90">GEMINI_API_KEY</code> so the browser is not blocked
              by CORS. Check Google AI billing if you see quota or access errors.
            </p>
          </div>
        ) : null}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
        <h2 className="text-lg font-semibold text-slate-100">Lesson timing & context</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-300" htmlFor="dur">
              Lesson duration (minutes)
            </label>
            <input
              id="dur"
              type="number"
              min={5}
              max={240}
              className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-100"
              value={lesson.durationMinutes}
              onChange={(e) =>
                updateLesson(id, {
                  durationMinutes: Number.parseInt(e.target.value, 10) || 1,
                })
              }
            />
          </div>
        </div>

        {phaseMinutes ? (
          <div className="mt-4">
            <p className="text-sm text-slate-400">Suggested time per phase</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PHASE_KEYS.map((k) => (
                <span
                  key={k}
                  className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-200"
                >
                  {PHASE_TITLE[k]} ~{phaseMinutes[k]} min
                </span>
              ))}
            </div>
          </div>
        ) : null}

        <fieldset className="mt-6">
          <legend className="text-sm font-medium text-slate-300">
            Audience for this lesson
          </legend>
          <p className="mt-1 text-sm text-slate-500">
            Same fields as your teaching profile (level, class size, ability). Use profile defaults
            or override for this lesson only.
          </p>
          <div className="mt-3 flex flex-wrap gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name="scope"
                checked={lesson.scope === 'useProfileDefaults'}
                onChange={() => setScope('useProfileDefaults')}
              />
              Follow profile defaults
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name="scope"
                checked={lesson.scope === 'custom'}
                onChange={() => setScope('custom')}
              />
              Custom for this lesson
            </label>
          </div>
        </fieldset>

        {lesson.scope === 'custom' ? (
          <div className="mt-4 grid gap-4 rounded-lg border border-slate-800 p-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-slate-300">Phase</span>
              <div className="flex gap-2">
                {(['primary', 'secondary'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`rounded-lg px-3 py-1.5 text-sm ${
                      custom.phase === p
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                    onClick={() => handlePhaseChange(p)}
                  >
                    {PHASE_LABEL[p]}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-slate-300" htmlFor="lvl">
                Level
              </label>
              <select
                id="lvl"
                value={custom.level}
                onChange={(e) => setCustom({ level: e.target.value })}
                className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-100"
              >
                {(custom.phase === 'primary'
                  ? PRIMARY_LEVELS
                  : SECONDARY_LEVELS
                ).map((lv) => (
                  <option key={lv} value={lv}>
                    {lv}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-slate-300" htmlFor="cs">
                Class size
              </label>
              <input
                id="cs"
                type="number"
                min={1}
                max={MAX_CLASS_SIZE}
                value={custom.classSize}
                onChange={(e) =>
                  setCustom({
                    classSize: Number.parseInt(e.target.value, 10) || 1,
                  })
                }
                className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-slate-300">Ability</span>
              <select
                value={custom.ability}
                onChange={(e) =>
                  setCustom({ ability: e.target.value as Ability })
                }
                className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-100"
              >
                {(['high', 'middle', 'low', 'mixed'] as const).map((a) => (
                  <option key={a} value={a}>
                    {ABILITY_LABEL[a]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : null}
      </section>

      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-12">
          <section>
            <h2 className="text-lg font-semibold text-slate-100">
              Lesson plan (Engage / Explore / Apply)
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Teacher-facing planning and pacing — separate from the student slide deck on the
              right.
            </p>
            <div className="mt-6 flex flex-col gap-10">
              {PHASE_KEYS.map((key) => {
                const groupSize = Math.max(2, Math.round(classSizeForHints / 4))
                const exploreHint =
                  key === 'explore'
                    ? ` With about ${classSizeForHints} students, groups of ~${groupSize} often work well—adjust as needed.`
                    : ''
                return (
                  <section key={key} className="flex flex-col gap-3">
                    <div>
                      <h3 className="text-xl font-semibold text-sky-400">
                        {PHASE_TITLE[key]}
                      </h3>
                      <p className="mt-1 text-sm text-slate-400">
                        {PHASE_HELPER[key]}
                        {exploreHint}
                      </p>
                    </div>
                    <RichEditor
                      label="Planning content"
                      value={lesson[key].html}
                      onChange={(html) =>
                        patchPhase(key, { ...lesson[key], html })
                      }
                    />
                    <div className="flex flex-col gap-1">
                      <label
                        className="text-sm font-medium text-slate-400"
                        htmlFor={`notes-${key}`}
                      >
                        Phase notes (optional)
                      </label>
                      <textarea
                        id={`notes-${key}`}
                        rows={3}
                        className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                        value={lesson[key].teacherNotes}
                        onChange={(e) =>
                          patchPhase(key, {
                            ...lesson[key],
                            teacherNotes: e.target.value,
                          })
                        }
                      />
                    </div>
                  </section>
                )
              })}
            </div>
          </section>

          <StudentSlidesEditor
            slides={lesson.studentSlides}
            onChange={(studentSlides) => updateLesson(id, { studentSlides })}
          />
        </div>

        <div className="lg:sticky lg:top-6">
          <h3 className="mb-3 text-sm font-medium uppercase tracking-wide text-slate-500">
            Student preview (projected deck)
          </h3>
          {deckSlides.length === 0 ? (
            <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-500">
              Add student slides below the lesson plan to preview them here.
            </p>
          ) : (
            <SlideDeck
              lessonTitle={lesson.title}
              metaLine={metaLine}
              durationMinutes={lesson.durationMinutes}
              slides={deckSlides}
              currentIndex={previewIndex}
              onIndexChange={setPreviewIndex}
              variant="preview"
              presenterNotes={
                lesson.studentSlides[
                  Math.min(previewIndex, lesson.studentSlides.length - 1)
                ]?.presenterNotes || null
              }
              keyboard={false}
            />
          )}
        </div>
      </div>

      <div className="flex justify-between border-t border-slate-800 pt-6">
        <button
          type="button"
          className="text-slate-400 hover:text-slate-200"
          onClick={() => navigate('/lessons')}
        >
          ← Back to lessons
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-200"
            onClick={exportLesson}
          >
            Export student HTML
          </button>
          <Link
            to={`/lessons/${id}/present`}
            className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-medium text-white"
          >
            Present
          </Link>
        </div>
      </div>
    </div>
  )
}
