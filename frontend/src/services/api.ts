import type {
  ApiError,
  AreaDto,
  AssignPermissionsRequest,
  AssignUserRoleRequest,
  BulkActionRequest,
  BulkActionResult,
  ChangePasswordRequest,
  CompleteTaskResponse,
  CreateAreaRequest,
  CreateRoleRequest,
  CreateTaskRequest,
  CreateUserRequest,
  HealthResponse,
  HeatmapDayDto,
  PaginatedTaskResponse,
  PermissionDto,
  ProcessDefinition,
  RoleDto,
  StartProcessResponse,
  TaskDto,
  TaskFilterRequest,
  TaskSummaryDto,
  UpdateAreaRequest,
  UpdateRoleRequest,
  UpdateTaskRequest,
  UpdateTaskStatusRequest,
  UpdateUserRequest,
  UserAreaAssignmentDto,
  UserDto,
  UserListRequest,
  UserListResponse,
  WorkflowTaskDto,
} from '../types/api';

import { fetchWithAuth } from './apiClient';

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

/**
 * Typed fetch wrapper using the global auth client (handles 403 automatically).
 */
export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  return fetchWithAuth<T>(path, init);
}

export { type HealthResponse } from '../types/api';
export { type TaskDto, type WorkflowTaskDto } from '../types/api';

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

/** `GET /api/workflow/tasks` → active user tasks (Flowable). */
export function getWorkflowTasks(): Promise<WorkflowTaskDto[]> {
  return apiRequest<{ tasks: WorkflowTaskDto[] }>('/api/workflow/tasks').then((body) => body.tasks);
}

/** `POST /api/workflow/tasks/{taskId}/complete` with body `{"variables":{...}}`. */
export function completeWorkflowTask(
  taskId: string,
  variables?: Record<string, unknown>,
): Promise<CompleteTaskResponse> {
  return apiRequest<CompleteTaskResponse>(`/api/workflow/tasks/${encodeURIComponent(taskId)}/complete`, {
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

/* ────────────────── Permissions API (read-only catalog) ────────────────── */

/** `GET /api/permissions` → flat list of all permissions. */
export function getPermissions(): Promise<PermissionDto[]> {
  return apiRequest<PermissionDto[]>('/api/permissions');
}

/** `GET /api/permissions/by-screen` → permissions grouped by screen. */
export function getPermissionsByScreen(): Promise<Record<string, PermissionDto[]>> {
  return apiRequest<Record<string, PermissionDto[]>>('/api/permissions/by-screen');
}

/* ────────────────── Roles API ────────────────── */

/** `GET /api/roles` → list all roles with permissions. */
export function getRoles(): Promise<RoleDto[]> {
  return apiRequest<RoleDto[]>('/api/roles');
}

/** `GET /api/roles/{id}` → get role by ID with permissions. */
export function getRole(id: string): Promise<RoleDto> {
  return apiRequest<RoleDto>(`/api/roles/${encodeURIComponent(id)}`);
}

/** `POST /api/roles` → create role. */
export function createRole(request: CreateRoleRequest): Promise<RoleDto> {
  return apiRequest<RoleDto>('/api/roles', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

/** `PATCH /api/roles/{id}` → update role name/description. */
export function updateRole(id: string, request: UpdateRoleRequest): Promise<RoleDto> {
  return apiRequest<RoleDto>(`/api/roles/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(request),
  });
}

/** `DELETE /api/roles/{id}` → delete role (validates no users assigned). */
export function deleteRole(id: string): Promise<void> {
  return apiRequest<void>(`/api/roles/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

/** `GET /api/roles/{id}/permissions` → get permissions assigned to role. */
export function getRolePermissions(id: string): Promise<PermissionDto[]> {
  return apiRequest<PermissionDto[]>(`/api/roles/${encodeURIComponent(id)}/permissions`);
}

/** `POST /api/roles/{id}/permissions` → assign permissions to role. */
export function assignRolePermissions(id: string, request: AssignPermissionsRequest): Promise<void> {
  return apiRequest<void>(`/api/roles/${encodeURIComponent(id)}/permissions`, {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

/* ────────────────── User-Role Assignment API ────────────────── */

/** `PATCH /api/users/{id}/role` → assign role to user (null = remove role). */
export function assignUserRole(id: string, request: AssignUserRoleRequest): Promise<UserDto> {
  return apiRequest<UserDto>(`/api/users/${encodeURIComponent(id)}/role`, {
    method: 'PATCH',
    body: JSON.stringify(request),
  });
}

/** `GET /api/users/{id}/role` → get user's current role ID (null if none). */
export function getUserRole(id: string): Promise<string | null> {
  return apiRequest<string | null>(`/api/users/${encodeURIComponent(id)}/role`);
}

/* ────────────────── Areas API ────────────────── */

/** `GET /api/areas` → list all areas. */
export function getAreas(): Promise<AreaDto[]> {
  return apiRequest<AreaDto[]>('/api/areas');
}

/** `GET /api/areas/enabled` → list all enabled areas. */
export function getEnabledAreas(): Promise<AreaDto[]> {
  return apiRequest<AreaDto[]>('/api/areas/enabled');
}

/** `GET /api/areas/{id}` → get area by ID. */
export function getArea(id: string): Promise<AreaDto> {
  return apiRequest<AreaDto>(`/api/areas/${encodeURIComponent(id)}`);
}

/** `POST /api/areas` → create area. */
export function createArea(request: CreateAreaRequest): Promise<AreaDto> {
  return apiRequest<AreaDto>('/api/areas', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

/** `PUT /api/areas/{id}` → update area. */
export function updateArea(id: string, request: UpdateAreaRequest): Promise<AreaDto> {
  return apiRequest<AreaDto>(`/api/areas/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(request),
  });
}

/** `DELETE /api/areas/{id}` → delete area. */
export function deleteArea(id: string): Promise<void> {
  return apiRequest<void>(`/api/areas/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

/** `GET /api/areas/{id}/users` → get user assignments for area. */
export function getAreaUserAssignments(id: string): Promise<UserAreaAssignmentDto[]> {
  return apiRequest<UserAreaAssignmentDto[]>(`/api/areas/${encodeURIComponent(id)}/users`);
}

/** `POST /api/areas/{id}/users` → assign user to area. */
export function assignUserToArea(id: string, assignment: UserAreaAssignmentDto): Promise<UserAreaAssignmentDto> {
  return apiRequest<UserAreaAssignmentDto>(`/api/areas/${encodeURIComponent(id)}/users`, {
    method: 'POST',
    body: JSON.stringify(assignment),
  });
}

/** `DELETE /api/areas/{id}/users/{userId}` → remove user from area. */
export function removeUserFromArea(id: string, userId: string): Promise<void> {
  return apiRequest<void>(`/api/areas/${encodeURIComponent(id)}/users/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
  });
}

/** `GET /api/areas/my-areas` → get areas for current user. */
export function getMyAreas(): Promise<AreaDto[]> {
  return apiRequest<AreaDto[]>('/api/areas/my-areas');
}

/* ────────────────── Tasks API ────────────────__ */

/** `GET /api/tasks` → paginated, filterable, sortable task list. */
export function getTasksFiltered(filter: TaskFilterRequest): Promise<PaginatedTaskResponse> {
  const params = new URLSearchParams();
  if (filter.statuses?.length) filter.statuses.forEach((s) => params.append('statuses', s));
  if (filter.area_id) params.set('areaId', filter.area_id);
  if (filter.assignee_id) params.set('assigneeId', filter.assignee_id);
  if (filter.creator_id) params.set('creatorId', filter.creator_id);
  if (filter.due_date_from) params.set('dueDateFrom', filter.due_date_from);
  if (filter.due_date_to) params.set('dueDateTo', filter.due_date_to);
  if (filter.completed_only !== undefined) params.set('completedOnly', String(filter.completed_only));
  if (filter.overdue_only !== undefined) params.set('overdueOnly', String(filter.overdue_only));
  if (filter.object_type) params.set('objectType', filter.object_type);
  if (filter.object_id) params.set('objectId', filter.object_id);
  if (filter.page !== undefined) params.set('page', String(filter.page));
  if (filter.size !== undefined) params.set('size', String(filter.size));
  if (filter.sort_by) params.set('sortBy', filter.sort_by);
  if (filter.sort_dir) params.set('sortDir', filter.sort_dir);
  return apiRequest<PaginatedTaskResponse>(`/api/tasks?${params.toString()}`);
}

/** `GET /api/tasks/{id}` → get task by ID. */
export function getTask(id: string): Promise<TaskDto> {
  return apiRequest<TaskDto>(`/api/tasks/${encodeURIComponent(id)}`);
}

/** `POST /api/tasks` → create task. */
export function createTask(request: CreateTaskRequest): Promise<TaskDto> {
  return apiRequest<TaskDto>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

/** `PUT /api/tasks/{id}` → update task. */
export function updateTask(id: string, request: UpdateTaskRequest): Promise<TaskDto> {
  return apiRequest<TaskDto>(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(request),
  });
}

/** `PATCH /api/tasks/{id}/status` → update task status. */
export function updateTaskStatus(id: string, request: UpdateTaskStatusRequest): Promise<TaskDto> {
  return apiRequest<TaskDto>(`/api/tasks/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify(request),
  });
}

/** `DELETE /api/tasks/{id}` → delete task. */
export function deleteTask(id: string): Promise<void> {
  return apiRequest<void>(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

/** `GET /api/tasks/my-tasks` → get tasks assigned to current user. */
export function getMyTasks(ascending: boolean = true): Promise<TaskSummaryDto[]> {
  return apiRequest<TaskSummaryDto[]>(`/api/tasks/my-tasks?ascending=${ascending}`);
}

/** `GET /api/tasks/my-tasks/open` → get open tasks assigned to current user. */
export function getMyOpenTasks(ascending: boolean = true): Promise<TaskSummaryDto[]> {
  return apiRequest<TaskSummaryDto[]>(`/api/tasks/my-tasks/open?ascending=${ascending}`);
}

/** `GET /api/tasks/my-tasks/count-open` → count open tasks assigned to current user. */
export function countMyOpenTasks(): Promise<number> {
  return apiRequest<number>('/api/tasks/my-tasks/count-open');
}

/** `GET /api/tasks/my-tasks/overdue-count` → count overdue tasks assigned to current user. */
export function countMyOverdueTasks(): Promise<number> {
  return apiRequest<number>('/api/tasks/my-tasks/overdue-count');
}

/** `GET /api/tasks/by-object?objectType=...&objectId=...` → get tasks by object. */
export function getTasksByObject(objectType: string, objectId: string): Promise<TaskDto[]> {
  return apiRequest<TaskDto[]>(`/api/tasks/by-object?objectType=${encodeURIComponent(objectType)}&objectId=${encodeURIComponent(objectId)}`);
}

/** `GET /api/tasks/heatmap?year=...&month=...` → get heatmap data for current user. */
export function getHeatmap(year: number, month: number): Promise<HeatmapDayDto[]> {
  return apiRequest<HeatmapDayDto[]>(`/api/tasks/heatmap?year=${year}&month=${month}`);
}

/** `GET /api/tasks/flowable/{flowableTaskId}` → get task by Flowable task ID. */
export function getTaskByFlowableId(flowableTaskId: string): Promise<TaskDto | null> {
  return apiRequest<TaskDto | null>(`/api/tasks/flowable/${encodeURIComponent(flowableTaskId)}`);
}
