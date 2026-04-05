import { RichEditor } from './RichEditor'
import { newStudentSlide } from '../lib/studentSlides'
import type { StudentSlide } from '../types'

interface StudentSlidesEditorProps {
  slides: StudentSlide[]
  onChange: (slides: StudentSlide[]) => void
}

function move(slides: StudentSlide[], index: number, delta: -1 | 1): StudentSlide[] {
  const j = index + delta
  if (j < 0 || j >= slides.length) return slides
  const next = [...slides]
  const t = next[index]
  next[index] = next[j]!
  next[j] = t!
  return next
}

export function StudentSlidesEditor({ slides, onChange }: StudentSlidesEditorProps) {
  const patchSlide = (index: number, patch: Partial<StudentSlide>) => {
    onChange(
      slides.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    )
  }

  const remove = (index: number) => {
    if (slides.length <= 1) return
    onChange(slides.filter((_, i) => i !== index))
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold text-emerald-300">Student slides</h2>
        <p className="mt-1 text-sm text-slate-400">
          What appears on the projector — like PowerPoint: use{' '}
          <strong className="text-slate-300">Insert image</strong> to add pictures from your computer
          (embedded in the lesson), or paste a public <code className="text-slate-500">https://</code>{' '}
          image link. Verbal or physical activities usually stay in the lesson plan only.
        </p>
      </div>

      {slides.map((slide, index) => (
        <section
          key={slide.id}
          className="rounded-xl border border-emerald-900/50 bg-emerald-950/20 p-4"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label className="sr-only" htmlFor={`slide-title-${slide.id}`}>
              Slide {index + 1} title
            </label>
            <input
              id={`slide-title-${slide.id}`}
              type="text"
              className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm font-medium text-slate-100"
              value={slide.title}
              onChange={(e) => patchSlide(index, { title: e.target.value })}
              placeholder="Slide title"
            />
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                className="rounded border border-slate-600 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40"
                disabled={index === 0}
                onClick={() => onChange(move(slides, index, -1))}
              >
                Up
              </button>
              <button
                type="button"
                className="rounded border border-slate-600 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40"
                disabled={index === slides.length - 1}
                onClick={() => onChange(move(slides, index, 1))}
              >
                Down
              </button>
              <button
                type="button"
                className="rounded border border-red-900/80 px-2 py-1 text-xs text-red-400 hover:bg-red-950/40 disabled:opacity-40"
                disabled={slides.length <= 1}
                onClick={() => remove(index)}
              >
                Remove
              </button>
            </div>
          </div>
          <RichEditor
            label="Slide content (students see this)"
            value={slide.html}
            onChange={(html) => patchSlide(index, { html })}
          />
          <div className="mt-3 flex flex-col gap-1">
            <label
              className="text-sm font-medium text-slate-400"
              htmlFor={`slide-notes-${slide.id}`}
            >
              Presenter notes (optional)
            </label>
            <textarea
              id={`slide-notes-${slide.id}`}
              rows={2}
              className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100"
              value={slide.presenterNotes}
              onChange={(e) =>
                patchSlide(index, { presenterNotes: e.target.value })
              }
              placeholder="What you say or watch for on this slide…"
            />
          </div>
        </section>
      ))}

      <button
        type="button"
        className="rounded-lg border border-dashed border-emerald-700 py-3 text-sm font-medium text-emerald-300 hover:bg-emerald-950/40"
        onClick={() => onChange([...slides, newStudentSlide({ title: `Slide ${slides.length + 1}` })])}
      >
        + Add student slide
      </button>
    </div>
  )
}
