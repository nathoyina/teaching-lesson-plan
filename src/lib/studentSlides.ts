import { PHASE_KEYS, PHASE_TITLE } from '../constants'
import type { Lesson, StudentSlide } from '../types'

export function newStudentSlide(partial?: Partial<Pick<StudentSlide, 'title'>>): StudentSlide {
  return {
    id: crypto.randomUUID(),
    title: partial?.title ?? 'Slide',
    html: '<p></p>',
    presenterNotes: '',
  }
}

/** Build student slides from E/E/A (migration / seed). */
export function studentSlidesFromLessonPhases(lesson: Lesson): StudentSlide[] {
  return PHASE_KEYS.map((k) => ({
    id: crypto.randomUUID(),
    title: PHASE_TITLE[k],
    html: lesson[k]?.html ?? '<p></p>',
    presenterNotes: '',
  }))
}

export function normalizeStudentSlides(lesson: Partial<Lesson>): StudentSlide[] {
  const raw = lesson.studentSlides
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.map((s) => ({
      id: typeof s.id === 'string' ? s.id : crypto.randomUUID(),
      title: typeof s.title === 'string' ? s.title : 'Slide',
      html: typeof s.html === 'string' ? s.html : '<p></p>',
      presenterNotes:
        typeof s.presenterNotes === 'string' ? s.presenterNotes : '',
    }))
  }
  if (lesson.engage && lesson.explore && lesson.apply) {
    return studentSlidesFromLessonPhases(lesson as Lesson)
  }
  return [newStudentSlide({ title: 'Slide 1' })]
}
