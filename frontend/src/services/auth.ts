import type { ApiError } from '../types/api';
import { fetchWithAuth } from './apiClient';

const TOKEN_KEY = 'interveloz_jwt';

export interface LoginResponse {
  token: string;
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

  const response = await fetch(path, { ...init, headers });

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

/** `POST /api/auth/login` with body `{"email": "...", "password": "..."}`. Stores the JWT on success. */
export async function login(email: string, password: string): Promise<LoginResponse> {
  const response = await authRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setToken(response.token);
  return response;
}

/** `GET /api/auth/me` → `{"email": "...", "fullName": "..."}`. */
export function me(): Promise<MeResponse> {
  return fetchWithAuth<MeResponse>('/api/auth/me');
}

export function logout(): void {
  clearToken();
}