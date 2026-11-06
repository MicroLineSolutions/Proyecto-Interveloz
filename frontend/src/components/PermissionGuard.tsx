import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { usePermissions } from '../hooks/usePermissions';
import { Permissions, type PermissionCode } from '../types/permissions';

interface PermissionGuardProps {
  /** Content to render when user has required permission(s). */
  children: ReactNode;
  /** Required permission code(s). User must have ALL of these. */
  permissions: PermissionCode | PermissionCode[];
  /** Component to render when user lacks permission (default: null) */
  fallback?: ReactNode;
  /** If true, redirect to /403 instead of rendering fallback */
  redirect?: boolean;
}

/**
 * Guard component that checks if the current user has the required permission(s).
 * If not, either renders a fallback or redirects to /403.
 *
 * Usage:
 *   <PermissionGuard permissions={Permissions.USUARIOS_CREAR}>
 *     <CreateUserButton />
 *   </PermissionGuard>
 *
 *   <PermissionGuard permissions={[Permissions.ROLES_LEER, Permissions.ROLES_CREAR]} redirect>
 *     <RolesPage />
 *   </PermissionGuard>
 */
export function PermissionGuard({ children, permissions, fallback, redirect = false }: PermissionGuardProps) {
  const { hasPermission, isAuthenticated } = usePermissions();
  const location = useLocation();

  const required = Array.isArray(permissions) ? permissions : [permissions];
  const hasAll = required.every((p) => hasPermission(p));

  // Not authenticated yet - token might still be loading
  if (!isAuthenticated) {
    return null; // Let the parent handle loading/auth state
  }

  if (hasAll) {
    return <>{children}</>;
  }

  // User is authenticated but lacks permission
  if (redirect) {
    // Store the attempted path for potential redirect after login
    return <Navigate to="/403" state={{ from: location }} replace />;
  }

  return fallback ?? null;
}

/**
 * Hook version for inline permission checks without JSX wrapping.
 *
 * Usage:
 *   const canCreate = useRequirePermission(Permissions.USUARIOS_CREAR);
 *   if (!canCreate) return <AccessDenied />;
 */
export function useRequirePermission(permission: PermissionCode | PermissionCode[]): boolean {
  const { hasPermission, isAuthenticated } = usePermissions();
  const required = Array.isArray(permission) ? permission : [permission];
  return isAuthenticated && required.every((p) => hasPermission(p));
}