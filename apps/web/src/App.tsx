import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './features/auth/auth-context';
import { LoginPage } from './features/auth/LoginPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './components/AppLayout';
import { MyBadgePage } from './features/badge/MyBadgePage';
import { MyHistoryPage } from './features/badge/MyHistoryPage';
import { UsersPage } from './features/admin/UsersPage';
import { ScannerPage } from './features/scanner/ScannerPage';
import { GlobalHistoryPage } from './features/admin/GlobalHistoryPage';

export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<MyBadgePage />} />
          <Route path="/history" element={<MyHistoryPage />} />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute requireRole="ADMIN">
                <UsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/scan"
            element={
              <ProtectedRoute requireRole="ADMIN">
                <ScannerPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/history"
            element={
              <ProtectedRoute requireRole="ADMIN">
                <GlobalHistoryPage />
              </ProtectedRoute>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
