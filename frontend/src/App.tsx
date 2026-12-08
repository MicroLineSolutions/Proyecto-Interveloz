import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from './pages/LoginPage';
import { DashboardLayout } from './layouts/DashboardLayout';
import { DashboardPage } from './pages/DashboardPage';
import { UsersPage } from './pages/UsersPage';
import { RolesPage } from './pages/RolesPage';
import { ForbiddenPage } from './pages/ForbiddenPage';
import { SystemStatusPage } from './pages/SystemStatusPage';
import { AreasPage } from './pages/AreasPage';
import { TasksPage } from './pages/TasksPage';
import { me, clearToken } from './services/auth';

interface PrivateRouteProps {
  children: React.ReactNode;
}

function PrivateRoute({ children }: PrivateRouteProps): React.ReactNode {
  const [isValidating, setIsValidating] = React.useState(true);
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);

  React.useEffect(() => {
    async function validateToken() {
      const token = localStorage.getItem('interveloz_jwt');
      if (!token) {
        setIsValidating(false);
        setIsAuthenticated(false);
        return;
      }

      try {
        await me();
        setIsAuthenticated(true);
      } catch {
        clearToken();
        setIsAuthenticated(false);
      } finally {
        setIsValidating(false);
      }
    }

    validateToken();
  }, []);

  if (isValidating) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <div>Cargando...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

/**
 * App shell: router with login/dashboard pages and a private route guard.
 *
 * Routes:
 * - "/login" → LoginPage (public)
 * - "/" → DashboardLayout > DashboardPage (protected, redirects to /login if no token)
 * - "*" → redirect to /login
 */
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/403" element={<ForbiddenPage />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <DashboardLayout />
            </PrivateRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="tareas" element={<TasksPage />} />
          <Route path="usuarios" element={<UsersPage />} />
          <Route path="areas" element={<AreasPage />} />
          <Route path="roles" element={<RolesPage />} />
          <Route path="system-status" element={<SystemStatusPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}