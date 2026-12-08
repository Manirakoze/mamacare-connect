import { Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from '../layouts/MainLayout'
import { ProtectedRoute } from '../components/auth/ProtectedRoute'
import { RoleRoute } from '../components/auth/RoleRoute'
import { AdminDashboardPage } from '../pages/AdminDashboardPage'
import { FamilyDashboardPage } from '../pages/FamilyDashboardPage'
import { HelperDashboardPage } from '../pages/HelperDashboardPage'
import { HomePage } from '../pages/HomePage'
import { LoginPage } from '../pages/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { RegisterPage } from '../pages/RegisterPage'
import { UnauthorizedPage } from '../pages/UnauthorizedPage'
import { useAuth } from '../hooks/useAuth'
import { EditHelperProfilePage } from '../pages/helpers/EditHelperProfilePage'
import { HelperServicesPage } from '../pages/helpers/HelperServicesPage'
import { HelperAvailabilityPage } from '../pages/helpers/HelperAvailabilityPage'
import { HelperVerificationPage } from '../pages/helpers/HelperVerificationPage'
import { MarketplacePage } from '../pages/helpers/MarketplacePage'
import { PublicHelperProfilePage } from '../pages/helpers/PublicHelperProfilePage'
import { PendingHelpersPage } from '../pages/admin/PendingHelpersPage'
import { HelperReviewPage } from '../pages/admin/HelperReviewPage'
import { HelperProfileSummaryPage } from '../pages/helpers/HelperProfileSummaryPage'

function DashboardRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={user.role === 'ADMIN' ? '/admin/dashboard' : user.role === 'HELPER' ? '/helper/dashboard' : '/family/dashboard'} replace />
}

export function AppRouter() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="sign-in" element={<Navigate to="/login" replace />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/marketplace" element={<MarketplacePage />} />
        <Route path="/helpers" element={<MarketplacePage />} />
        <Route path="/helpers/:helperId" element={<PublicHelperProfilePage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardRedirect />} />
          <Route element={<RoleRoute allowedRoles={['FAMILY']} />}>
            <Route path="/family/dashboard" element={<FamilyDashboardPage />} />
          </Route>
          <Route element={<RoleRoute allowedRoles={['HELPER']} />}>
            <Route path="/helper/dashboard" element={<HelperDashboardPage />} />
            <Route path="/helper/profile" element={<EditHelperProfilePage />} />
            <Route path="/helper/profile/summary" element={<HelperProfileSummaryPage />} />
            <Route path="/helper/services" element={<HelperServicesPage />} />
            <Route path="/helper/availability" element={<HelperAvailabilityPage />} />
            <Route path="/helper/verification" element={<HelperVerificationPage />} />
          </Route>
          <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/helpers" element={<PendingHelpersPage />} />
            <Route path="/admin/helpers/pending" element={<PendingHelpersPage />} />
            <Route path="/admin/helpers/:helperId" element={<HelperReviewPage />} />
            <Route path="/admin/helpers/:helperId/review" element={<HelperReviewPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
