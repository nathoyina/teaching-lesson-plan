import { useEffect } from 'react'
import { sanitizeHtml } from '../lib/sanitize'

export interface SlideItem {
  id: string
  title: string
  html: string
}

interface SlideDeckProps {
  lessonTitle: string
  metaLine: string | null
  durationMinutes: number
  slides: SlideItem[]
  currentIndex: number
  onIndexChange: (index: number) => void
  variant: 'preview' | 'present'
  presenterNotes?: string | null
  keyboard?: boolean
  className?: string
}

export function SlideDeck({
  lessonTitle,
  metaLine,
  durationMinutes,
  slides,
  currentIndex,
  onIndexChange,
  variant,
  presenterNotes,
  keyboard = true,
  className = '',
}: SlideDeckProps) {
  const safeIndex =
    slides.length === 0
      ? 0
      : Math.min(Math.max(0, currentIndex), slides.length - 1)
  const slide = slides[safeIndex]

  useEffect(() => {
    if (!keyboard || slides.length === 0) return
    const wrap = (i: number) =>
      ((i % slides.length) + slides.length) % slides.length
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault()
        onIndexChange(wrap(safeIndex + 1))
      }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault()
        onIndexChange(wrap(safeIndex - 1))
      }
      if (e.key === 'Home') {
        e.preventDefault()
        onIndexChange(0)
      }
      if (e.key === 'End') {
        e.preventDefault()
        onIndexChange(slides.length - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [keyboard, slides.length, safeIndex, onIndexChange])

  const heightClass =
    variant === 'present'
      ? 'min-h-0 flex-1 flex flex-col'
      : 'min-h-[320px] max-h-[70vh]'

  return (
    <div
      className={`slide-deck rounded-lg border border-slate-700 shadow-xl ${heightClass} overflow-hidden ${className}`}
    >
      <header className="slide-deck-header">
        <span className="truncate text-left font-semibold text-slate-100">
          {lessonTitle}
        </span>
        <span className="slide-deck-meta shrink-0 text-right">
          {metaLine ? `${metaLine} · ` : ''}
          {durationMinutes} min
        </span>
      </header>

      {slide && (
        <div className="slide-deck-body flex-1 overflow-y-auto">
          <p className="slide-deck-badge mb-4">{slide.title}</p>
          <div
            className="slide-deck-content"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(slide.html) }}
          />
          {presenterNotes ? (
            <div className="slide-presenter-notes">
              <strong>Presenter notes</strong>
              <div className="mt-2 whitespace-pre-wrap">{presenterNotes}</div>
            </div>
          ) : null}
        </div>
      )}

      <footer className="slide-deck-footer">
        <span className="slide-deck-meta">
          {slides.length === 0 ? '0 / 0' : `${safeIndex + 1} / ${slides.length}`}
        </span>
        <div className="slide-deck-dots">
          {slides.map((s, j) => (
            <button
              key={s.id}
              type="button"
              className="slide-deck-dot h-2 min-w-2 border-0 bg-transparent p-0"
              aria-label={`Go to slide ${j + 1}`}
              aria-current={j === safeIndex}
              onClick={() => onIndexChange(j)}
            />
          ))}
        </div>
        <span className="slide-deck-hint hidden sm:inline">
          ← → Space to navigate
        </span>
      </footer>
    </div>
  )
}
