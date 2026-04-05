import { Navigate, useNavigate } from 'react-router-dom'
import { ProfileForm } from '../components/ProfileForm'
import { useAppStore } from '../store/useAppStore'
import type { TeacherProfile } from '../types'

const defaultProfile: TeacherProfile = {
  phase: 'primary',
  level: 'P4',
  classSize: 30,
  ability: 'mixed',
}

export function OnboardingPage() {
  const profile = useAppStore((s) => s.profile)
  const setProfile = useAppStore((s) => s.setProfile)
  const navigate = useNavigate()

  if (profile) {
    return <Navigate to="/lessons" replace />
  }

  const onSubmit = (p: TeacherProfile) => {
    setProfile(p)
    navigate('/lessons', { replace: true })
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center px-4 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-slate-50">
          Set up your teaching profile
        </h1>
        <p className="mt-2 text-slate-400">
          Sets your <strong className="text-slate-300">audience</strong> (level, class size, ability)
          and defaults for each lesson. You can change this anytime under <strong className="text-slate-300">Profile</strong>.
        </p>
      </div>
      <ProfileForm
        initial={defaultProfile}
        submitLabel="Save and continue"
        onSubmit={onSubmit}
      />
    </div>
  )
}
