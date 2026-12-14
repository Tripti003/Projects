import { Route, Routes } from 'react-router-dom';
import { PortalLayout } from '@/layouts/PortalLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import { DirectoryPage } from '@/pages/DirectoryPage';
import { HomePage } from '@/pages/HomePage';
import { LegalPage } from '@/pages/LegalPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PortalPage } from '@/pages/PortalPage';
import { RequestsPage } from '@/pages/RequestsPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { VerifyOtpPage } from '@/pages/auth/VerifyOtpPage';
import { ProtectedRoute, RolePortalRedirect } from '@/routes/ProtectedRoute';

export function AppRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/requests" element={<RequestsPage />} />
        <Route path="/directory" element={<DirectoryPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-otp" element={<VerifyOtpPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/legal/:doc" element={<LegalPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route
        path="/portal"
        element={
          <ProtectedRoute>
            <PortalLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<RolePortalRedirect />} />
        <Route path=":role" element={<PortalPage />} />
      </Route>
    </Routes>
  );
}
