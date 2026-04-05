import { sanitizeHtml } from '../sanitize'
import type { StudentSlide } from '../../types'
import { geminiGenerateJson } from './geminiClient'
import { getLessonDraftResponseSchema } from './lessonDraftResponseSchema'
import { imagenGenerateDataUrl } from './imagenPredict'
import { parseAssistantJson } from './parseAssistantJson'
import type { AiSettings } from '../../types'
import type { PhaseMinutes } from '../timeSplit'

const MAX_IMAGEN_SLIDES = 5

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

export interface GenerateDraftInput {
  ai: AiSettings
  lessonTitle: string
  topicHint: string
  durationMinutes: number
  phaseMinutes: PhaseMinutes
  /** One line, e.g. "Primary P4 · 30 students · Mixed ability" */
  contextLine: string
}

export interface GeneratedPhase {
  html: string
  teacherNotes: string
}

export interface GeneratedDraft {
  engage: GeneratedPhase
  explore: GeneratedPhase
  apply: GeneratedPhase
  /** Student-facing deck (separate from the lesson plan). */
  studentSlides: StudentSlide[]
  /** Non-fatal issues (e.g. Imagen blocked, schema fallback). Shown after Generate. */
  imageGenerationWarnings: string[]
}

function asString(v: unknown, fallback: string): string {
  return typeof v === 'string' ? v : fallback
}

function normalizeHtml(html: string): string {
  const trimmed = html.trim()
  if (!trimmed) return '<p></p>'
  return sanitizeHtml(trimmed)
}

function minimalFallbackSlide(lessonTitle: string): StudentSlide[] {
  const t = lessonTitle.trim() || 'Lesson'
  return [
    {
      id: crypto.randomUUID(),
      title: t,
      html: '<p><strong>Today</strong></p><p>Much of this lesson is led verbally or through movement — follow the lesson plan. Slides appear only where they help the whole class.</p>',
      presenterNotes: '',
    },
  ]
}

function parseStudentSlides(
  raw: unknown,
  lessonTitle: string,
): { slides: StudentSlide[]; imagePrompts: (string | null)[] } {
  if (!Array.isArray(raw) || raw.length === 0) {
    const m = minimalFallbackSlide(lessonTitle)
    return { slides: m, imagePrompts: m.map(() => null) }
  }
  const paired = raw.map((item, i) => {
    const o = item as Record<string, unknown>
    const ip = o.imagePrompt ?? o.image_prompt
    const imagePrompt =
      typeof ip === 'string' && ip.trim() ? ip.trim().slice(0, 480) : null
    return {
      slide: {
        id: crypto.randomUUID(),
        title: typeof o.title === 'string' ? o.title : `Slide ${i + 1}`,
        html: normalizeHtml(asString(o.html, '<p></p>')),
        presenterNotes: asString(o.presenterNotes, '').trim(),
      },
      imagePrompt,
    }
  })
  const nonEmpty = paired.filter(
    (p) => p.slide.html.replace(/<[^>]+>/g, '').trim().length > 0,
  )
  if (nonEmpty.length === 0) {
    const m = minimalFallbackSlide(lessonTitle)
    return { slides: m, imagePrompts: m.map(() => null) }
  }
  return {
    slides: nonEmpty.map((p) => p.slide),
    imagePrompts: nonEmpty.map((p) => p.imagePrompt),
  }
}

async function embedImagenOnSlides(
  slides: StudentSlide[],
  imagePrompts: (string | null)[],
  ai: AiSettings,
): Promise<{ slides: StudentSlide[]; warnings: string[] }> {
  const warnings: string[] = []
  let used = 0
  const out: StudentSlide[] = []
  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i]
    const prompt = imagePrompts[i]
    if (!prompt || used >= MAX_IMAGEN_SLIDES) {
      if (prompt && used >= MAX_IMAGEN_SLIDES) {
        warnings.push(
          `Slide “${slide.title}”: skipped image (limit of ${MAX_IMAGEN_SLIDES} AI images per run).`,
        )
      }
      out.push(slide)
      continue
    }
    try {
      const dataUrl = await imagenGenerateDataUrl(ai, prompt)
      const alt = 'AI-generated illustration for this slide'
      const imgHtml = `<p><img src="${dataUrl}" alt="${escapeAttr(alt)}" /></p>`
      const merged = normalizeHtml(imgHtml + slide.html)
      if (!merged.includes('data:image/')) {
        warnings.push(
          `Slide “${slide.title}”: image was removed by the editor sanitizer (try a shorter prompt or smaller image).`,
        )
        out.push(slide)
        continue
      }
      out.push({
        ...slide,
        html: merged,
      })
      used++
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.warn('[Imagen]', msg)
      warnings.push(`Slide “${slide.title}”: ${msg}`)
      out.push(slide)
    }
  }
  return { slides: out, warnings }
}

export async function generateLessonDraft(
  input: GenerateDraftInput,
): Promise<GeneratedDraft> {
  const {
    ai,
    lessonTitle,
    topicHint,
    durationMinutes,
    phaseMinutes,
    contextLine,
  } = input

  const system = `You are helping a teacher in a Singapore school plan and resource ONE lesson.

VOICE AND ROLE
- The teacher is the one presenting. Write as the teacher would speak to the class: use "we", "let's", and direct address to students. Never write "your teacher", "the teacher will", or third person about the teacher.
- Student-facing slide text must sound like words on the screen while the teacher presents — not like a handout about a teacher.

TWO SEPARATE OUTPUTS (one JSON object)

1) LESSON PLAN — Engage → Explore → Apply (TEACHER ONLY)
   - Richer than slides: timing, transitions, what to say, how to group students, safety, formative checks.
   - Include activities that are ONLY verbal (discussion, think-pair-share) or PHYSICAL (e.g. line up, change places, gallery walk, move to corners) HERE in the plan and phase notes — NOT as student slides.
   - "engageHtml", "exploreHtml", "applyHtml": HTML. Allowed tags: p, br, ul, ol, li, strong, em, img (optional).
   - "engageNotes", "exploreNotes", "applyNotes": plain text; use for scripted lines, management, and physical-activity instructions.

2) STUDENT SLIDES — PROJECTED DECK (what appears on screen)
   - This is NOT a copy of the lesson plan. Use slides ONLY where projection helps: key question, short prompt, diagram, photo, keyword, success criteria, short task wording.
   - Do NOT create slides for activities that are purely verbal or purely physical — those stay in the lesson plan only. No slide that only says "stand up and line up" unless you need one visual anchor; prefer zero slides for that beat.
   - It is normal to have FEWER slides than activities (e.g. 3–10 slides for a whole lesson). Do not pad with redundant slides.
   - When a custom illustration would help, set "imagePrompt" to a short English Imagen prompt (clear subject + style, e.g. "simple labeled diagram of the water cycle for primary students, flat educational illustration"). Leave "imagePrompt" empty ("") if no image is needed or if a real photo URL is better.
   - Optionally you may still include <img src="https://..." alt="..."/> for a specific publicly reachable photo when you have a good URL; do not duplicate the same idea in both https img and imagePrompt.
   - Allowed tags in slide html: p, br, ul, ol, li, strong, em, img (with src and alt).

JSON keys (required):
- engageHtml, exploreHtml, applyHtml, engageNotes, exploreNotes, applyNotes
- studentSlides: array of { "title", "html", "presenterNotes?", "imagePrompt?" } — imagePrompt is a string (may be empty)

Forbidden: script, style, iframes, data: URLs, javascript: URLs. JSON only, valid UTF-8.`

  const user = `Lesson title: ${lessonTitle || 'Untitled'}
${topicHint.trim() ? `Focus / topic / objectives: ${topicHint.trim()}` : 'No extra topic hint — infer from title only.'}

Class context: ${contextLine}
Total lesson time: ${durationMinutes} minutes.
Suggested phase times: Engage ~${phaseMinutes.engage} min, Explore ~${phaseMinutes.explore} min, Apply ~${phaseMinutes.apply} min.

Produce: (1) a full three-phase lesson plan with teacher voice, including verbal and physical activities in the plan as appropriate; (2) a lean student slide deck; use "imagePrompt" on at most a few slides where a generated illustration clearly helps (empty string on other slides).`

  const draftWarnings: string[] = []
  let raw: string
  try {
    raw = await geminiGenerateJson(ai, system, user, {
      responseJsonSchema: getLessonDraftResponseSchema(),
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    try {
      raw = await geminiGenerateJson(ai, system, user)
      draftWarnings.push(
        `Structured JSON was not used (${msg.slice(0, 200)}). AI slide images are less reliable. Try model gemini-2.0-flash or gemini-2.5-flash in Profile → AI.`,
      )
    } catch {
      throw e
    }
  }

  const parsed = parseAssistantJson(raw) as Record<string, unknown>

  const engage: GeneratedPhase = {
    html: normalizeHtml(asString(parsed.engageHtml, '<p></p>')),
    teacherNotes: asString(parsed.engageNotes, '').trim(),
  }
  const explore: GeneratedPhase = {
    html: normalizeHtml(asString(parsed.exploreHtml, '<p></p>')),
    teacherNotes: asString(parsed.exploreNotes, '').trim(),
  }
  const apply: GeneratedPhase = {
    html: normalizeHtml(asString(parsed.applyHtml, '<p></p>')),
    teacherNotes: asString(parsed.applyNotes, '').trim(),
  }

  const { slides: parsedSlides, imagePrompts } = parseStudentSlides(
    parsed.studentSlides,
    lessonTitle,
  )
  const { slides: withImages, warnings: imagenWarnings } =
    await embedImagenOnSlides(parsedSlides, imagePrompts, ai)

  return {
    engage,
    explore,
    apply,
    studentSlides: withImages,
    imageGenerationWarnings: [...draftWarnings, ...imagenWarnings],
  }
}
