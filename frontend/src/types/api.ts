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

/** Entry of the `tasks` array returned by `GET /api/tasks`. */
export interface TaskDto {
  taskId: string;
  name: string;
  processInstanceId: string;
  processKey: string;
  created: string;
  priority?: number | null;
  dueDate?: string | null;
}

/** Body of `POST /api/tasks/{taskId}/complete` (200 on success). */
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
