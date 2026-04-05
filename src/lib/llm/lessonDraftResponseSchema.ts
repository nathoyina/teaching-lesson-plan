/**
 * JSON Schema for Gemini structured output so every slide includes `imagePrompt`
 * (empty string when no image). Gemini 2.0 Flash expects `propertyOrdering` on objects.
 * @see https://ai.google.dev/gemini-api/docs/structured-output
 */
export const LESSON_DRAFT_RESPONSE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    engageHtml: {
      type: 'string',
      description: 'HTML lesson plan Engage phase (teacher-only).',
    },
    exploreHtml: {
      type: 'string',
      description: 'HTML lesson plan Explore phase (teacher-only).',
    },
    applyHtml: {
      type: 'string',
      description: 'HTML lesson plan Apply phase (teacher-only).',
    },
    engageNotes: { type: 'string', description: 'Teacher notes for Engage.' },
    exploreNotes: { type: 'string', description: 'Teacher notes for Explore.' },
    applyNotes: { type: 'string', description: 'Teacher notes for Apply.' },
    studentSlides: {
      type: 'array',
      description:
        'Student-facing slides. Each item must include imagePrompt (English Imagen prompt or empty string).',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          html: {
            type: 'string',
            description: 'Slide body HTML (no data: URLs).',
          },
          presenterNotes: { type: 'string' },
          imagePrompt: {
            type: 'string',
            description:
              'Short English prompt for an AI-generated illustration, or empty string if none.',
          },
        },
        required: ['title', 'html', 'presenterNotes', 'imagePrompt'],
        propertyOrdering: ['title', 'html', 'presenterNotes', 'imagePrompt'],
      },
    },
  },
  required: [
    'engageHtml',
    'exploreHtml',
    'applyHtml',
    'engageNotes',
    'exploreNotes',
    'applyNotes',
    'studentSlides',
  ],
  propertyOrdering: [
    'engageHtml',
    'exploreHtml',
    'applyHtml',
    'engageNotes',
    'exploreNotes',
    'applyNotes',
    'studentSlides',
  ],
} satisfies Record<string, unknown>

export function getLessonDraftResponseSchema(): Record<string, unknown> {
  return LESSON_DRAFT_RESPONSE_JSON_SCHEMA
}
