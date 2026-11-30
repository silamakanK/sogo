import { Navigate, Route, Routes } from 'react-router-dom'
import { LoginPage } from '../features/auth/LoginPage'
import { SignupPage } from '../features/auth/SignupPage'
import { HomePlaceholder } from '../pages/HomePlaceholder'
import { GuestOnly, RequireRole } from './guards'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/connexion" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/inscription" element={<GuestOnly><SignupPage /></GuestOnly>} />
      <Route path="/" element={<RequireRole role="client"><HomePlaceholder space="client" /></RequireRole>} />
      <Route path="/boucher" element={<RequireRole role="butcher"><HomePlaceholder space="butcher" /></RequireRole>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
