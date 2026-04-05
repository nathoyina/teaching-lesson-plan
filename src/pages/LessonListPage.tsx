import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'

export function LessonListPage() {
  const navigate = useNavigate()
  const profile = useAppStore((s) => s.profile)
  const lessons = useAppStore((s) => s.lessons)
  const addLesson = useAppStore((s) => s.addLesson)
  const duplicateLesson = useAppStore((s) => s.duplicateLesson)
  const deleteLesson = useAppStore((s) => s.deleteLesson)

  if (!profile) {
    return <Navigate to="/onboarding" replace />
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">Your lessons</h1>
          <p className="mt-1 text-slate-400">
            Build slide-style HTML lessons with Engage, Explore, and Apply.
          </p>
        </div>
        <button
          type="button"
          className="rounded-lg bg-sky-600 px-4 py-2.5 font-medium text-white hover:bg-sky-500"
          onClick={() => {
            const newId = addLesson()
            navigate(`/lessons/${newId}/edit`)
          }}
        >
          New lesson
        </button>
      </div>

      {lessons.length === 0 ? (
        <p className="mt-12 text-center text-slate-500">
          No lessons yet. Create one to get started.
        </p>
      ) : (
        <ul className="mt-8 flex flex-col gap-3">
          {lessons.map((lesson) => (
            <li
              key={lesson.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <Link
                  to={`/lessons/${lesson.id}/edit`}
                  className="text-lg font-medium text-sky-400 hover:text-sky-300"
                >
                  {lesson.title}
                </Link>
                <p className="text-sm text-slate-500">
                  {lesson.durationMinutes} min · updated{' '}
                  {new Date(lesson.updatedAt).toLocaleString()}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to={`/lessons/${lesson.id}/present`}
                  className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
                >
                  Present
                </Link>
                <Link
                  to={`/lessons/${lesson.id}/edit`}
                  className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
                  onClick={() => {
                    const nid = duplicateLesson(lesson.id)
                    if (nid) navigate(`/lessons/${nid}/edit`)
                  }}
                >
                  Duplicate
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-red-900/80 px-3 py-1.5 text-sm text-red-400 hover:bg-red-950/50"
                  onClick={() => {
                    if (
                      confirm(
                        `Delete “${lesson.title}”? This cannot be undone.`,
                      )
                    ) {
                      deleteLesson(lesson.id)
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
