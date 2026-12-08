/*
 * TypeScript mirrors of the S4 REST JSON contract.
 *
 * The backend serializes exactly these shapes; keep both sides byte-for-byte
 * in sync (see odd/tasks/project-base.md, spec S4).
 */

/** Body of `GET /api/health` (200 when every component is UP, 503 otherwise). */
export interface HealthResponse {
  status: string;
  components: Record<string, string>;
}

/** Entry of the `processes` array returned by `GET /api/workflows`. */
export interface ProcessDefinition {
  key: string;
  name: string;
  version: number;
  deployed: boolean;
}

/** Body of `POST /api/workflows/{processKey}` (201 on success). */
export interface StartProcessResponse {
  instanceId: string;
  processKey: string;
  startedAt: string;
}

/** Entry of the `tasks` array returned by `GET /api/workflow/tasks` (Flowable user tasks). */
export interface WorkflowTaskDto {
  taskId: string;
  name: string;
  processInstanceId: string;
  processKey: string;
  created: string;
  priority?: number | null;
  dueDate?: string | null;
}

/** Body of `POST /api/workflow/tasks/{taskId}/complete` (200 on success). */
export interface CompleteTaskResponse {
  taskId: string;
  completed: boolean;
  processEnded: boolean;
}

/** Error body returned by every 4xx/5xx response (`@RestControllerAdvice`). */
export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}

/** User DTO (response) */
export interface UserDto {
  id: string;
  email: string;
  fullName: string;
  enabled: boolean;
  roleId: string | null;
  createdAt: string;
  updatedAt: string | null;
}

/** Request para crear usuario */
export interface CreateUserRequest {
  email: string;
  password: string;
  fullName: string;
  roleId?: string | null;
}

/** Request para actualizar usuario */
export interface UpdateUserRequest {
  fullName?: string;
  enabled?: boolean;
}

/** Request para cambio de contraseña.
 *  - Admin changing another user's password: only `newPassword` required.
 *  - User changing own password: `currentPassword` + `newPassword` required. */
export interface ChangePasswordRequest {
  currentPassword?: string;
  newPassword: string;
}

/** Acción masiva */
export type BulkActionType = 'LOCK' | 'UNLOCK';

export interface BulkActionRequest {
  userIds: string[];
  action: BulkActionType;
}

/** Resultado de acción masiva */
export interface BulkActionResult {
  successful: string[];
  failed: Record<string, string>;
}

/** Parámetros de listado de usuarios */
export interface UserListRequest {
  page: number;
  size: number;
  sortBy: string;
  sortDir: 'asc' | 'desc';
  filterEmail?: string;
  filterName?: string;
  filterEnabled?: boolean;
  filterRoleId?: string;
}

/** Respuesta paginada de usuarios */
export interface UserListResponse {
  users: UserDto[];
  total: number;
  page: number;
  size: number;
  totalPages: number;
}

/** Permission DTO (catálogo) */
export interface PermissionDto {
  id: string;
  code: string;
  screen: string;
  action: string;
  description: string;
  isSystem: boolean;
}

/** Role DTO */
export interface RoleDto {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string | null;
  permissions: PermissionDto[];
}

/** Request para crear rol */
export interface CreateRoleRequest {
  name: string;
  description: string;
}

/** Request para actualizar rol */
export interface UpdateRoleRequest {
  name: string;
  description: string;
}

/** Request para asignar permisos a un rol */
export interface AssignPermissionsRequest {
  permissionIds: string[];
}

/** Request para asignar rol a usuario */
export interface AssignUserRoleRequest {
  roleId: string | null;
}

/* ────────────────── Areas API ────────────────── */

export interface AreaDto {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateAreaRequest {
  name: string;
  description?: string;
}

export interface UpdateAreaRequest {
  name: string;
  description?: string;
  enabled?: boolean;
}

export interface UserAreaAssignmentDto {
  userId: string;
  areaId: string;
}

/* ────────────────── Tasks API (new task manager) ────────────────── */

export interface TaskDto {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  due_date: string | null;
  has_time: boolean;
  creator_id: string;
  creator_email: string | null;
  creator_name: string | null;
  assignee_id: string | null;
  assignee_email: string | null;
  assignee_name: string | null;
  area_id: string | null;
  area_name: string | null;
  object_type: string | null;
  object_id: string | null;
  object_url: string | null;
  flowable_task_id: string | null;
  process_instance_id: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface TaskSummaryDto {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_date: string | null;
  has_time: boolean;
  object_type: string | null;
  object_id: string | null;
  object_url: string | null;
  created_at: string;
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  due_date?: string | null;
  has_time?: boolean;
  assignee_id?: string | null;
  area_id?: string | null;
  object_type?: string;
  object_id?: string;
  object_url?: string;
}

export interface UpdateTaskRequest {
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  due_date?: string | null;
  has_time?: boolean;
  assignee_id?: string | null;
  area_id?: string | null;
  object_type?: string;
  object_id?: string;
  object_url?: string;
}

export interface UpdateTaskStatusRequest {
  status: string;
}

export interface TaskFilterRequest {
  statuses?: string[];
  area_id?: string | null;
  assignee_id?: string | null;
  creator_id?: string | null;
  due_date_from?: string | null;
  due_date_to?: string | null;
  completed_only?: boolean;
  overdue_only?: boolean;
  object_type?: string;
  object_id?: string;
  page?: number;
  size?: number;
  sort_by?: string;
  sort_dir?: 'asc' | 'desc';
}

export interface PaginatedTaskResponse {
  content: TaskDto[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
}

export interface HeatmapDayDto {
  date: string;
  task_count: number;
  intensity: number;
}

/* ────────────────── Workflow Tasks API (Flowable) ────────────────── */

export interface FlowableTaskDto {
  id: string;
  name: string;
  process_instance_id: string;
  process_key: string;
  created: string;
  priority: number | null;
  due_date: string | null;
  variables: Record<string, unknown>;
}

export interface TasksResponse {
  tasks: FlowableTaskDto[];
}