import type { FormEvent } from 'react'
import { useState } from 'react'
import {
  ABILITY_LABEL,
  MAX_CLASS_SIZE,
  PHASE_LABEL,
  PRIMARY_LEVELS,
  SECONDARY_LEVELS,
} from '../constants'
import type { Ability, Phase, TeacherProfile } from '../types'

interface ProfileFormProps {
  initial: TeacherProfile
  submitLabel: string
  onSubmit: (profile: TeacherProfile) => void
}

export function ProfileForm({
  initial,
  submitLabel,
  onSubmit,
}: ProfileFormProps) {
  const [phase, setPhase] = useState<Phase>(initial.phase)
  const [level, setLevel] = useState(initial.level)
  const [classSize, setClassSize] = useState(String(initial.classSize))
  const [ability, setAbility] = useState<Ability>(initial.ability)
  const [error, setError] = useState<string | null>(null)

  const levels = phase === 'primary' ? PRIMARY_LEVELS : SECONDARY_LEVELS

  const handlePhase = (p: Phase) => {
    setPhase(p)
    const nextLevels = p === 'primary' ? PRIMARY_LEVELS : SECONDARY_LEVELS
    if (!(nextLevels as readonly string[]).includes(level)) {
      setLevel(nextLevels[0])
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const n = Number.parseInt(classSize, 10)
    if (!Number.isFinite(n) || n < 1 || n > MAX_CLASS_SIZE) {
      setError(`Enter a class size between 1 and ${MAX_CLASS_SIZE}.`)
      return
    }
    setError(null)
    onSubmit({
      phase,
      level,
      classSize: n,
      ability,
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto flex max-w-lg flex-col gap-5 rounded-xl border border-slate-800 bg-slate-900/40 p-6"
    >
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-slate-300" htmlFor="phase">
          Level (Singapore)
        </label>
        <div className="flex flex-wrap gap-2">
          {(['primary', 'secondary'] as const).map((p) => (
            <button
              key={p}
              type="button"
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                phase === p
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              onClick={() => handlePhase(p)}
            >
              {PHASE_LABEL[p]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-slate-300" htmlFor="level">
          Grade / level
        </label>
        <select
          id="level"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-100"
        >
          {levels.map((lv) => (
            <option key={lv} value={lv}>
              {lv}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-slate-300" htmlFor="size">
          Number of students in the class
        </label>
        <input
          id="size"
          type="number"
          min={1}
          max={MAX_CLASS_SIZE}
          value={classSize}
          onChange={(e) => setClassSize(e.target.value)}
          className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-100"
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-slate-300">Ability</span>
        <div className="grid gap-2 sm:grid-cols-2">
          {(['high', 'middle', 'low', 'mixed'] as const).map((a) => (
            <button
              key={a}
              type="button"
              className={`rounded-lg px-3 py-2 text-left text-sm transition ${
                ability === a
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              onClick={() => setAbility(a)}
            >
              {ABILITY_LABEL[a]}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="rounded-lg bg-sky-600 px-4 py-2.5 font-medium text-white hover:bg-sky-500"
      >
        {submitLabel}
      </button>
    </form>
  )
}
