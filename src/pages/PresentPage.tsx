import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { SlideDeck } from '../components/SlideDeck'
import { formatContextLine, resolveLessonContext } from '../lib/resolveContext'
import { useAppStore } from '../store/useAppStore'

export function PresentPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const profile = useAppStore((s) => s.profile)
  const lesson = useAppStore((s) => s.lessons.find((l) => l.id === id))
  const shellRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)

  const context = lesson && profile ? resolveLessonContext(lesson, profile) : null
  const metaLine = context ? formatContextLine(context) : null

  const deck = lesson?.studentSlides ?? []
  const slides = deck.map((s) => ({
    id: s.id,
    title: s.title,
    html: s.html,
  }))

  const presenterNotes =
    deck.length > 0
      ? deck[Math.min(index, deck.length - 1)]?.presenterNotes || null
      : null

  const exit = useCallback(() => {
    navigate(`/lessons/${id}/edit`)
  }, [navigate, id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (document.fullscreenElement) {
          void document.exitFullscreen()
        } else {
          exit()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [exit])

  if (!profile) {
    return <Navigate to="/onboarding" replace />
  }

  if (!lesson || !id) {
    return <Navigate to="/lessons" replace />
  }

  const enterFullscreen = () => {
    const el = shellRef.current
    if (!el) return
    void el.requestFullscreen().catch(() => {
      /* user gesture may be required */
    })
  }

  return (
    <div
      ref={shellRef}
      className="flex min-h-dvh flex-col bg-slate-950 text-slate-100"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2">
        <Link
          to={`/lessons/${id}/edit`}
          className="text-sm text-sky-400 hover:text-sky-300"
        >
          ← Edit lesson
        </Link>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm hover:bg-slate-800"
            onClick={enterFullscreen}
          >
            Fullscreen
          </button>
          <button
            type="button"
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm hover:bg-slate-700"
            onClick={exit}
          >
            Exit
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        {slides.length === 0 ? (
          <p className="text-center text-slate-500">
            No student slides yet. Add slides in the lesson editor.
          </p>
        ) : (
          <SlideDeck
            lessonTitle={lesson.title}
            metaLine={metaLine}
            durationMinutes={lesson.durationMinutes}
            slides={slides}
            currentIndex={index}
            onIndexChange={setIndex}
            variant="present"
            presenterNotes={presenterNotes || null}
            keyboard
            className="flex-1"
          />
        )}
      </div>
    </div>
  )
}
