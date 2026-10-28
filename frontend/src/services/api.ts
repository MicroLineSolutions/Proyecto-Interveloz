import type {
  ApiError,
  CompleteTaskResponse,
  HealthResponse,
  ProcessDefinition,
  StartProcessResponse,
  TaskDto,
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

  const response = await fetch(path, { ...init, headers });

  if (!response.ok) {
    const payload = await parseErrorBody(response);
    throw new ApiRequestError(
      payload?.message ?? `Request failed with HTTP status ${response.status}`,
      response.status,
      payload,
    );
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
