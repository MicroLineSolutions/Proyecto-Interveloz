import type { ApiError } from '../types/api';
import { fetchWithAuth } from './apiClient';

const TOKEN_KEY = 'interveloz_jwt';

/** Decodifica el JWT y devuelve el user ID (claim "sub") sin verificar firma. */
export function getCurrentUserId(): string | null {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

export interface LoginResponse {
  token: string;
}

export interface RefreshResponse {
  accessToken: string;
}

export interface MeResponse {
  id: string;
  email: string;
  fullName: string;
  roleId: string | null;
  roleName: string | null;
}

export class AuthError extends Error {
  readonly status: number;
  readonly payload: ApiError | null;

  constructor(message: string, status: number, payload: ApiError | null) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
    this.payload = payload;
  }
}

async function parseErrorBody(response: Response): Promise<ApiError | null> {
  try {
    return (await response.json()) as ApiError;
  } catch {
    return null;
  }
}

async function authRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Include credentials to send/receive httpOnly cookies
  const response = await fetch(path, { ...init, headers, credentials: 'include' });

  if (!response.ok) {
    const payload = await parseErrorBody(response);
    throw new AuthError(
      payload?.message ?? `Request failed with HTTP status ${response.status}`,
      response.status,
      payload,
    );
  }

  return (await response.json()) as T;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export function isAuthenticated(): boolean {
  return getToken() !== null;
}

/** `POST /api/auth/login` with body `{"email": "...", "password": "..."}`. Stores the JWT on success. Refresh token is set as httpOnly cookie by backend. */
export async function login(email: string, password: string): Promise<LoginResponse> {
  const response = await authRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setToken(response.token);
  return response;
}

/** `POST /api/auth/refresh` → `{"accessToken": "..."}`. Refresh token is sent automatically via httpOnly cookie. */
export async function refresh(): Promise<RefreshResponse> {
  // No Authorization header needed - refresh token is in httpOnly cookie
  const response = await fetch('/api/auth/refresh', {
    method: 'POST',
    credentials: 'include',
  });

  if (!response.ok) {
    const payload = await parseErrorBody(response);
    throw new AuthError(
      payload?.message ?? `Refresh failed with HTTP status ${response.status}`,
      response.status,
      payload,
    );
  }

  const data = (await response.json()) as RefreshResponse;
  setToken(data.accessToken);
  return data;
}

/** `POST /api/auth/logout` → 204. Clears refresh token cookie and local access token. */
export async function logout(): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } finally {
    clearToken();
  }
}

/** `GET /api/auth/me` → `{"email": "...", "fullName": "..."}`. */
export function me(): Promise<MeResponse> {
  return fetchWithAuth<MeResponse>('/api/auth/me');
}