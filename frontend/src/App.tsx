import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { PublicLayout } from './layouts/PublicLayout';
import { AppLayout } from './layouts/AppLayout';
import { LandingPage } from './pages/LandingPage';
import { AboutPage } from './pages/AboutPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { LoginPage } from './features/auth/LoginPage';
import { OtpVerificationPage } from './features/auth/OtpVerificationPage';
import { ForgotPasswordPage, ResetPasswordPage } from './features/auth/ForgotResetPasswordPage';
import { StudentDashboardPage } from './features/dashboard/StudentDashboardPage';
import { ModulesListPage } from './features/modules/ModulesListPage';
import { ModuleDetailPage } from './features/modules/ModuleDetailPage';
import { QuizPage } from './features/quizzes/QuizPage';
import { ModuleAssessmentPage } from './features/personality/ModuleAssessmentPage';
import { HarmonyProfilePage } from './features/personality/HarmonyProfilePage';
import { ReflectionJournalPage } from './features/reflections/ReflectionJournalPage';
import { ScenariosPage } from './features/scenarios/ScenariosPage';
import { AiAssistantPage } from './features/assistant/AiAssistantPage';
import { AdminDashboardPage } from './features/admin/AdminDashboardPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode; requireAdmin?: boolean }> = ({
  children,
  requireAdmin = false,
}) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-warmwhite text-sm text-forest-600">
        Loading HarmonyHub...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/app/dashboard" replace />;
  }
  return <>{children}</>;
};

const LoginOtpRoute: React.FC = () => {
  const { setSessionUser } = useAuth();
  const navigate = useNavigate();

  return (
    <OtpVerificationPage
      mode="login"
      onVerifiedLogin={(data) => {
        setSessionUser(data.user, data.access_token, data.refresh_token);
        navigate(data.user.role === 'admin' ? '/admin' : '/app/dashboard', { replace: true });
      }}
    />
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify-email" element={<OtpVerificationPage mode="register" />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/verify-login-otp" element={<LoginOtpRoute />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
          </Route>

          {/* Student & Authenticated Routes */}
          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/app/dashboard" replace />} />
            <Route path="dashboard" element={<StudentDashboardPage />} />
            <Route path="modules" element={<ModulesListPage />} />
            <Route path="modules/:moduleId" element={<ModuleDetailPage />} />
            <Route path="quizzes/:quizId" element={<QuizPage />} />
            <Route path="assessments/:moduleId" element={<ModuleAssessmentPage />} />
            <Route path="personality" element={<HarmonyProfilePage />} />
            <Route path="reflections" element={<ReflectionJournalPage />} />
            <Route path="scenarios" element={<ScenariosPage />} />
            <Route path="assistant" element={<AiAssistantPage />} />
          </Route>

          {/* Admin Protected Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
