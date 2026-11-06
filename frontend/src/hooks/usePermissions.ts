import { useMemo } from 'react';
import { Permissions, type PermissionCode } from '../types/permissions';

const TOKEN_KEY = 'interveloz_jwt';

interface JwtPayload {
  sub: string;
  fullName?: string;
  permissions?: string[];
  jti?: string;
  iat?: number;
  exp?: number;
}

/**
 * Decodes the JWT from localStorage and returns the parsed payload.
 * Returns null if no token or invalid token.
 */
function decodeToken(): JwtPayload | null {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;

  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const decoded = JSON.parse(atob(payload));
    return decoded as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Hook to access the current user's permissions from the JWT.
 * Provides `hasPermission(code)` to check if the user has a specific permission.
 *
 * Usage:
 *   const { hasPermission, permissions, isLoading } = usePermissions();
 *   if (hasPermission(Permissions.USUARIOS_CREAR)) { ... }
 */
export function usePermissions() {
  const permissions = useMemo((): string[] => {
    const payload = decodeToken();
    return payload?.permissions ?? [];
  }, []);

  // Memoize the check function so it doesn't change on every render
  const hasPermission = useMemo(
    () => (code: PermissionCode): boolean => permissions.includes(code),
    [permissions]
  );

  const isLoading = useMemo(() => permissions.length === 0 && localStorage.getItem(TOKEN_KEY) !== null, [permissions]);

  return {
    /** Array of permission codes from the JWT */
    permissions,
    /** Check if the user has a specific permission */
    hasPermission,
    /** True if we have a token but haven't decoded permissions yet (should be instant) */
    isLoading,
    /** Convenience: true if user is authenticated (has any token) */
    isAuthenticated: permissions.length > 0 || localStorage.getItem(TOKEN_KEY) !== null,
  };
}

/**
 * Convenience hook that returns just the `hasPermission` function.
 * Useful when you only need to check permissions in a component.
 */
export function useHasPermission(): (code: PermissionCode) => boolean {
  const { hasPermission } = usePermissions();
  return hasPermission;
}