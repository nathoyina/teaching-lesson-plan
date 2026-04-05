import { PHASE_LABEL, ABILITY_LABEL } from '../constants'
import type { Lesson, LessonContextOverride, TeacherProfile } from '../types'

export function resolveLessonContext(
  lesson: Lesson,
  profile: TeacherProfile | null,
): LessonContextOverride | null {
  if (lesson.scope === 'custom' && lesson.customOverrides) {
    return lesson.customOverrides
  }
  if (!profile) return null
  return {
    phase: profile.phase,
    level: profile.level,
    classSize: profile.classSize,
    ability: profile.ability,
  }
}

export function formatContextLine(ctx: LessonContextOverride): string {
  return `${PHASE_LABEL[ctx.phase]} ${ctx.level} · ${ctx.classSize} students · ${ABILITY_LABEL[ctx.ability]}`
}
