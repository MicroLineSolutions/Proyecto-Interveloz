# Feature: Roles y Permisos (Configuración)

**Branch**: `feature/roles-permissions` (crear desde `feature/gestion-usuarios`)
**Delivery**: `ask-on-risk` — pedir estrategia si supera ~400 líneas
**Test runner**: `docker compose --profile test run --build --rm backend-test`

## Specs

**S1** — Entidades JPA: `Role`, `Permission`, `RolePermission` con relaciones correctas (PK compuesta en RolePermission, FK roleId en User única).

**S2** — Migraciones Flyway:
- `V2__create_roles_permissions.sql`: tablas role, permission, role_permission con índices.
- `V3__seed_permissions.sql`: insert catálogo de permisos (solo módulos USUARIOS, ROLES, DASHBOARD).
- `V4__add_role_to_user.sql`: `ALTER TABLE users ADD COLUMN role_id UUID REFERENCES role(id);` + índice único por usuario.
- `V5__seed_default_roles.sql`: `SUPER_ADMIN` (todos los permisos), `OPERADOR_USUARIOS` (solo permisos USUARIOS).

**S3** — Repositorios Spring Data: `RoleRepository`, `PermissionRepository`, `RolePermissionRepository` con queries necesarias.

**S4** — DTOs (records en `dto/`):
- `PermissionDto(id, code, screen, action, description, isSystem)`
- `RoleDto(id, name, description, createdAt, updatedAt, permissions: Set<PermissionDto>)`
- `CreateRoleRequest(name, description)`
- `UpdateRoleRequest(name, description)`
- `AssignPermissionsRequest(permissionIds: Set<UUID>)`
- `AssignUserRoleRequest(roleId: UUID | null)`

**S5** — PermissionService: catálogo read-only (`findAll()`, `findByScreen()`, `findByCode()`).

**S6** — RoleService: CRUD roles + `assignPermissions(roleId, permissionIds[])` + validaciones (rol sin usuarios para borrar, name único).

**S7** — UserService extensión: `assignRole(userId, roleId | null)` + validación (rol existe, usuario existe).

**S8** — PermissionController: `GET /api/permissions`, `GET /api/permissions/by-screen`.

**S9** — RoleController: `GET /api/roles` (paginado), `GET /api/roles/{id}`, `POST /api/roles`, `PATCH /api/roles/{id}`, `DELETE /api/roles/{id}`, `GET /api/roles/{id}/permissions`, `POST /api/roles/{id}/permissions`.

**S10** — UserController extensión: `PATCH /api/users/{id}/role`, `GET /api/users/{id}/role`.

**S11** — Frontend tipos: `Permission`, `Role`, `CreateRoleRequest`, `UpdateRoleRequest`, `AssignPermissionsRequest`, `AssignUserRoleRequest` en `types/api.ts`.

**S12** — Frontend servicios: `getPermissions()`, `getPermissionsByScreen()`, `getRoles()`, `getRole()`, `createRole()`, `updateRole()`, `deleteRole()`, `getRolePermissions()`, `assignRolePermissions()`, `assignUserRole()`, `getUserRole()` en `services/api.ts`.

**S13** — Pantalla `/roles` (`RolesPage.tsx`): tabla paginada (Nombre, Descripción, #Permisos, #Usuarios, Acciones), modal Crear/Editar (nombre, descripción), modal Gestionar Permisos (árbol por pantalla con checkboxes ACCESO + acciones granulares, select all/deselect all por pantalla).

**S14** — Integración en `UserModal.tsx` y `UserTable.tsx`: selector de rol (opcional "Sin rol"), validación 1 rol/usuario.

**S15** — Sidebar: items "Dashboard", "Usuarios", "Roles" (bajo "Usuarios"), visible según permisos.

**S16** — Seed de roles por defecto: 
- `SUPER_ADMIN` (todos los 16 permisos)
- `OPERADOR_USUARIOS` (9 permisos USUARIOS: ACCESO, LEER, CREAR, EDITAR, CAMBIAR_PASS, CAMBIAR_PASS_PROPIO, BLOQUEAR, DESBLOQUEAR, ELIMINAR)
- `USUARIO` (1 permiso: USUARIOS_CAMBIAR_PASS_PROPIO — solo cambia su propia contraseña)

**S17** — Limpieza de módulos de muestra: eliminar permisos/migraciones/frontend de TAREAS, CUENTA, SISTEMA, BASE_DATOS, API.

## Tasks

| ID | Specs | Route | Commit |
|----|-------|-------|--------|
| T1 | S1, S2, S3 | inline | — |
| T2 | S4 | inline | — |
| T3 | S5, S6 | inline | — |
| T4 | S7 | inline | — |
| T5 | S8 | inline | — |
| T6 | S9 | inline | — |
| T7 | S10 | inline | — |
| T8 | S11, S12 | inline | — |
| T9 | S13 | inline | — |
| T10 | S14 | inline | — |
| T11 | S15 | inline | — |
| T12 | S16 | inline | — |
| T13 | S17 (limpieza módulos muestra) | inline | — |

## Log

**L1** (2026-11-05): Usuario aprueba ADR-0009 y solicita implementación. Inicio T1.

**L2** (2026-11-06): Limpieza de módulos de muestra (TAREAS, CUENTA, SISTEMA, BASE_DATOS, API) - migraciones V3/V5, sidebar, seed DB.

**L3** (2026-11-06): Rebuild completo y verificación: DB limpia, migraciones V1-V5 aplicadas (15 permisos, 2 roles por defecto), backend API funcional (CRUD roles, asignar permisos, asignar rol a usuario), frontend proxy funcional, sidebar limpio (Dashboard, Usuarios, Roles), flujo completo probado end-to-end.

**L4** (2026-11-06): Agregado permiso `USUARIOS_CAMBIAR_PASS_PROPIO` (cambiar propia contraseña) - V3 seed actualizado a 16 permisos, V5 seed automático a ambos roles (SUPER_ADMIN=16, OPERADOR_USUARIOS=9).

**L5** (2026-11-06): Agregado rol `USUARIO` genérico con solo permiso `USUARIOS_CAMBIAR_PASS_PROPIO` — usuario básico sin acceso a Usuarios ni Roles, solo puede cambiar su propia contraseña. V5 actualizado, 3 roles por defecto ahora.