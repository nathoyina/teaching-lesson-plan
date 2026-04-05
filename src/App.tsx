import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { LessonEditPage } from './pages/LessonEditPage'
import { LessonListPage } from './pages/LessonListPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { PresentPage } from './pages/PresentPage'
import { SettingsPage } from './pages/SettingsPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/lessons/:id/present" element={<PresentPage />} />
        <Route element={<Layout />}>
          <Route path="/lessons" element={<LessonListPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/lessons/:id/edit" element={<LessonEditPage />} />
        </Route>
        <Route path="/" element={<Navigate to="/lessons" replace />} />
        <Route path="*" element={<Navigate to="/lessons" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
