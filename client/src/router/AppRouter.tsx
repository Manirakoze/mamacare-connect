import { Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from '../layouts/MainLayout'
import { FamilyDashboardPage } from '../pages/FamilyDashboardPage'
import { HelperDashboardPage } from '../pages/HelperDashboardPage'
import { HomePage } from '../pages/HomePage'
import { LoginPage } from '../pages/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { RegisterPage } from '../pages/RegisterPage'

export function AppRouter() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="sign-in" element={<Navigate to="/login" replace />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="dashboard" element={<Navigate to="/family/dashboard" replace />} />
        <Route path="family/dashboard" element={<FamilyDashboardPage />} />
        <Route path="helper/dashboard" element={<HelperDashboardPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
