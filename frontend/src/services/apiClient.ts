const TOKEN_KEY = 'interveloz_jwt';

/**
 * Global fetch wrapper with 403 handling.
 * All API calls should use this instead of raw `fetch`.
 */
export async function fetchWithAuth<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // Attach JWT from localStorage if present
  const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(path, { ...init, headers });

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