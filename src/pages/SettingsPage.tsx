import { Navigate } from 'react-router-dom'
import { AiSettingsPanel } from '../components/AiSettingsPanel'
import { ProfileForm } from '../components/ProfileForm'
import { useAppStore } from '../store/useAppStore'

export function SettingsPage() {
  const profile = useAppStore((s) => s.profile)
  const setProfile = useAppStore((s) => s.setProfile)

  if (!profile) {
    return <Navigate to="/onboarding" replace />
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-50">Teaching profile</h1>
      <p className="mt-1 text-slate-400">
        Audience and class defaults: Singapore level (Primary/Secondary and grade), class size, and
        ability. Used for new lessons and for lessons set to “follow profile defaults.”
      </p>
      <div className="mt-8">
        <ProfileForm
          initial={profile}
          submitLabel="Save profile"
          onSubmit={(p) => setProfile(p)}
        />
      </div>
      <AiSettingsPanel />
      <p className="mt-4 text-center text-sm text-slate-500">
        Saved in this browser only. Export lessons as HTML for classroom machines.
      </p>
    </div>
  )
}
