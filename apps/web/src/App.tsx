import '@/styles/theme.css';
import '@/styles/brand.css';

import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';

import { ProtectedRoute } from '@/components/ProtectedRoute';

import LoginPage from '@/pages/LoginPage';
import SignupPage from '@/pages/SignupPage';
import DashboardPage from '@/pages/DashboardPage';
import HorsesPage from '@/pages/HorsesPage';
import HorseDetailPage from '@/pages/HorseDetailPage';
import AlertsPage from '@/pages/AlertsPage';
import ImportPage from '@/pages/ImportPage';
import NotFoundPage from '@/pages/NotFoundPage';

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/horses"
          element={
            <ProtectedRoute>
              <HorsesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/horses/:id"
          element={
            <ProtectedRoute>
              <HorseDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/alerts"
          element={
            <ProtectedRoute>
              <AlertsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/import"
          element={
            <ProtectedRoute>
              <ImportPage />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Toaster richColors position="top-right" />
    </>
  );
}
