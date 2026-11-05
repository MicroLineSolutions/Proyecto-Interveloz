import type {
  ApiError,
  BulkActionRequest,
  BulkActionResult,
  ChangePasswordRequest,
  CompleteTaskResponse,
  CreateUserRequest,
  HealthResponse,
  ProcessDefinition,
  StartProcessResponse,
  TaskDto,
  UpdateUserRequest,
  UserDto,
  UserListRequest,
  UserListResponse,
} from '../types/api';

/** Process key of the technical demo process auto-deployed by the backend. */
export const DEMO_PROCESS_KEY = 'demoReview';

/**
 * Error thrown by `apiRequest` for non-2xx responses.
 *
 * `message` carries the parsed `ApiError.message` from the backend when the
 * returned body matches the S4 error contract; `payload` keeps the full body.
 */
export class ApiRequestError extends Error {
  readonly status: number;
  readonly payload: ApiError | null;

  constructor(message: string, status: number, payload: ApiError | null) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.payload = payload;
  }
}

async function parseErrorBody(response: Response): Promise<ApiError | null> {
  try {
    return (await response.json()) as ApiError;
  } catch {
    // Body was not JSON; fall back to the generic status message.
    return null;
  }
}

/**
 * Thin typed fetch wrapper for the S4 contract.
 *
 * All endpoints go through relative `/api/...` paths so the Vite dev-server
 * proxy (or any same-origin deployment) forwards them to the backend.
 */
export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // Attach JWT from localStorage if present (for protected endpoints)
  const token = typeof window !== 'undefined' ? localStorage.getItem('interveloz_jwt') : null;
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(path, { ...init, headers });

  if (!response.ok) {
    const payload = await parseErrorBody(response);
    throw new ApiRequestError(
      payload?.message ?? `Request failed with HTTP status ${response.status}`,
      response.status,
      payload,
    );
  }

  // 204 No Content and other responses without body should not call .json()
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined as T;
  }

  return (await response.json()) as T;
}

/** `GET /api/health` → `{"status":"UP","components":{"database":"UP",...}}`. */
export function getHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>('/api/health');
}

/** `GET /api/workflows` → deployed process definitions. */
export function getProcesses(): Promise<ProcessDefinition[]> {
  return apiRequest<{ processes: ProcessDefinition[] }>('/api/workflows').then(
    (body) => body.processes,
  );
}

/** `POST /api/workflows/{processKey}` with body `{"variables":{...}}`. */
export function startProcess(
  processKey: string,
  variables?: Record<string, unknown>,
): Promise<StartProcessResponse> {
  return apiRequest<StartProcessResponse>(`/api/workflows/${encodeURIComponent(processKey)}`, {
    method: 'POST',
    body: JSON.stringify({ variables: variables ?? {} }),
  });
}

/** `GET /api/tasks` → active user tasks. */
export function getTasks(): Promise<TaskDto[]> {
  return apiRequest<{ tasks: TaskDto[] }>('/api/tasks').then((body) => body.tasks);
}

/** `POST /api/tasks/{taskId}/complete` with body `{"variables":{...}}`. */
export function completeTask(
  taskId: string,
  variables?: Record<string, unknown>,
): Promise<CompleteTaskResponse> {
  return apiRequest<CompleteTaskResponse>(`/api/tasks/${encodeURIComponent(taskId)}/complete`, {
    method: 'POST',
    body: JSON.stringify({ variables: variables ?? {} }),
  });
}

/* ────────────────── Users API ────────────────── */

/** `GET /api/users` → paginated, filterable, sortable user list. */
export function getUsers(request: UserListRequest): Promise<UserListResponse> {
  const params = new URLSearchParams({
    page: String(request.page),
    size: String(request.size),
    sortBy: request.sortBy,
    sortDir: request.sortDir,
  });
  if (request.filterEmail) params.set('filterEmail', request.filterEmail);
  if (request.filterName) params.set('filterName', request.filterName);
  if (request.filterEnabled !== undefined) params.set('filterEnabled', String(request.filterEnabled));
  return apiRequest<UserListResponse>(`/api/users?${params.toString()}`);
}

/** `POST /api/users` → create user. */
export function createUser(request: CreateUserRequest): Promise<UserDto> {
  return apiRequest<UserDto>('/api/users', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

/** `GET /api/users/{id}` → get user by ID. */
export function getUser(id: string): Promise<UserDto> {
  return apiRequest<UserDto>(`/api/users/${encodeURIComponent(id)}`);
}

/** `PATCH /api/users/{id}` → update user. */
export function updateUser(id: string, request: UpdateUserRequest): Promise<UserDto> {
  return apiRequest<UserDto>(`/api/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(request),
  });
}

/** `POST /api/users/{id}/change-password` → change password. */
export function changePassword(id: string, request: ChangePasswordRequest): Promise<void> {
  return apiRequest<void>(`/api/users/${encodeURIComponent(id)}/change-password`, {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

/** `POST /api/users/bulk-action` → bulk lock/unlock. */
export function bulkActionUsers(request: BulkActionRequest): Promise<BulkActionResult> {
  return apiRequest<BulkActionResult>('/api/users/bulk-action', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}
