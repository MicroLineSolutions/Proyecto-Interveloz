const TOKEN_KEY = 'interveloz_jwt';

// Flag to prevent concurrent refresh attempts
let isRefreshing = false;
let pendingRequests: Array<(token: string) => void> = [];

/**
 * Global fetch wrapper with 401/403 handling and automatic token refresh.
 * All API calls should use this instead of raw `fetch`.
 */
export async function fetchWithAuth<T>(path: string, init?: RequestInit): Promise<T> {
  return fetchWithAuthInternal<T>(path, init, false);
}

async function fetchWithAuthInternal<T>(path: string, init?: RequestInit, isRetry = false): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // Attach JWT from localStorage if present
  const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Include credentials to send/receive httpOnly cookies
  const response = await fetch(path, { ...init, headers, credentials: 'include' });

  // Handle 403 Forbidden - redirect to /403 page
  if (response.status === 403) {
    // Do NOT clear token - 403 means authenticated but not authorized
    // Token should only be cleared on 401 (unauthenticated) or explicit logout
    if (typeof window !== 'undefined') {
      // Use replace to avoid adding to history stack
      window.location.replace('/403');
    }
    // Throw to stop further processing
    throw new Error('Forbidden: Insufficient permissions');
  }

  // Handle 401 Unauthorized - try to refresh token and retry
  if (response.status === 401 && !isRetry) {
    const newToken = await attemptTokenRefresh();
    if (newToken) {
      // Retry the original request with the new token
      return fetchWithAuthInternal<T>(path, init, true);
    }
    // Refresh failed - clear token and redirect to login
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
      window.location.replace('/login');
    }
    throw new Error('Session expired. Please log in again.');
  }

  if (!response.ok) {
    let message = `Request failed with HTTP status ${response.status}`;
    try {
      const errorBody = await response.json();
      if (errorBody?.message) {
        message = errorBody.message;
      }
    } catch {
      // Ignore JSON parse errors
    }
    throw new Error(message);
  }

  // 204 No Content and other responses without body
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined as T;
  }

  return (await response.json()) as T;
}

async function attemptTokenRefresh(): Promise<string | null> {
  // If already refreshing, wait for the ongoing refresh
  if (isRefreshing) {
    return new Promise((resolve) => {
      pendingRequests.push(resolve);
    });
  }

  isRefreshing = true;

  try {
    const response = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as { accessToken: string };
    const newToken = data.accessToken;

    // Store new access token
    if (typeof window !== 'undefined') {
      localStorage.setItem(TOKEN_KEY, newToken);
    }

    // Resolve all pending requests with the new token
    pendingRequests.forEach((resolve) => resolve(newToken));
    pendingRequests = [];

    return newToken;
  } catch {
    return null;
  } finally {
    isRefreshing = false;
  }
}

/**
 * Convenience function for GET requests with auth.
 */
export function getWithAuth<T>(path: string): Promise<T> {
  return fetchWithAuth<T>(path, { method: 'GET' });
}

/**
 * Convenience function for POST requests with auth.
 */
export function postWithAuth<T>(path: string, body: unknown): Promise<T> {
  return fetchWithAuth<T>(path, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/**
 * Convenience function for PATCH requests with auth.
 */
export function patchWithAuth<T>(path: string, body: unknown): Promise<T> {
  return fetchWithAuth<T>(path, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

/**
 * Convenience function for DELETE requests with auth.
 */
export function deleteWithAuth<T>(path: string): Promise<T> {
  return fetchWithAuth<T>(path, { method: 'DELETE' });
}