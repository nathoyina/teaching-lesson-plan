import { Link, Outlet } from 'react-router-dom'

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link
            to="/lessons"
            className="text-lg font-semibold tracking-tight text-sky-400 hover:text-sky-300"
          >
            Classroom Slides
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link
              to="/lessons"
              className="text-slate-400 hover:text-slate-200"
            >
              Lessons
            </Link>
            <Link
              to="/settings"
              className="text-slate-400 hover:text-slate-200"
            >
              Profile
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
