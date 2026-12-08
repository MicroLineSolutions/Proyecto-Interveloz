# ADR-0009: Modelo de Roles y Permisos por Acción con Acceso a Pantalla

- Estado: **Implementado y Verificado** (2026-11-12)
- Alcance: Autorización y configuración de accesos
- **Actualizado 2026-11-12 (TD-002): JWT Access Token + Refresh Token integrados**

## Contexto

La plataforma necesita un sistema de autorización configurable que permita:
- Definir roles y asignar permisos granulares por acción (no solo por pantalla).
- Controlar visibilidad de menús y acceso a rutas mediante permisos de "acceso a pantalla".
- Asignar un único rol por usuario para evitar contradicciones de permisos.
- Servir como patrón replicable para todos los módulos futuros (Tareas, Procesos, Sistema, etc.).

La seguridad era `permitAll` (ADR-0004). Este ADR definió el modelo de datos y API *antes* de activar enforcement real. **Enforcement activado en TD-001 (2026-11-12): `@EnableMethodSecurity` + `@PreAuthorize` en controladores + `SecurityIntegrationTest` verificado.** **JWT + Refresh Tokens implementados en TD-002 (2026-11-12): Access token 15min + Refresh token 7d con rotación y revocación en BD.**

## Decisión

### 1. Catálogo de Permisos (maestro, inmutable desde UI)

Cada permiso tiene:
- `code`: String único, formato `<MODULO>_<ACCION>` (ej: `USUARIOS_CREAR`, `USUARIOS_ACCESO`).
- `screen`: Agrupación lógica / módulo (ej: `USUARIOS`, `ROLES`, `TAREAS`).
- `action`: Verbo de la acción (`ACCESO`, `LEER`, `CREAR`, `EDITAR`, `ELIMINAR`, `BLOQUEAR`, `DESBLOQUEAR`, `CAMBIAR_PASS`, `ASIGNAR_PERMISOS`).
- `description`: Texto legible para UI.
- `isSystem`: true = solo seed, no editable desde UI.

### 2. Dos tipos de permisos

| Tipo | Código ejemplo | Uso |
|------|----------------|-----|
| **Acceso a pantalla** | `USUARIOS_ACCESO` | Muestra/oculta opción en sidebar + guarda ruta (`/usuarios`). Binario (sí/no). |
| **Acción granular** | `USUARIOS_CREAR`, `USUARIOS_EDITAR`, `USUARIOS_BLOQUEAR`... | Habilita/deshabilita botones, modals, endpoints dentro de la pantalla. |

**Dependencia UI**: Marcar una acción granular → auto-marca su `*_ACCESO`. Desmarcar `*_ACCESO` → desmarca todas sus acciones.

### 3. Entidades

```
Role (id, name, description, createdAt, updatedAt)
Permission (id, code, screen, action, description, isSystem)
RolePermission (roleId, permissionId, grantedAt, grantedBy)  -- PK compuesta
User.roleId (FK nullable a Role, UNIQUE por usuario → 1 rol máx.)
```

### 4. API

```
# Catálogo (read-only para UI)
GET /api/permissions              → lista plana
GET /api/permissions/by-screen    → Map<screen, Permission[]>

# Roles
GET    /api/roles                  → paginado
GET    /api/roles/{id}             → detalle + permisos
POST   /api/roles                  → crear (name, description)
PATCH  /api/roles/{id}             → editar name/description
DELETE /api/roles/{id}             → borrar (validar: 0 usuarios asignados)
GET    /api/roles/{id}/permissions → permisos actuales
POST   /api/roles/{id}/permissions → set permisos (body: permissionIds[])

# Asignación usuario-rol
PATCH /api/users/{id}/role         → { roleId: UUID | null }
GET   /api/users/{id}/role         → rol actual
```

### 5. Frontend — Pantalla de Roles (`/roles`)

- Tabla: Nombre, Descripción, #Permisos, #Usuarios, Acciones.
- Modal Crear/Editar: Nombre, Descripción.
- Modal **Gestionar Permisos** (árbol por pantalla):
  ```
  ☐ USUARIOS (USUARIOS_ACCESO)
      ☐ Leer    ☐ Crear    ☐ Editar    ☐ Bloquear    ☐ Desbloquear    ☐ Cambiar pass    ☐ Eliminar
  ☐ ROLES (ROLES_ACCESO)
      ☐ Leer    ☐ Crear    ☐ Editar    ☐ Asignar permisos    ☐ Eliminar
  ☐ TAREAS (TAREAS_ACCESO)
      ☐ Leer    ☐ Crear    ☐ Editar    ☐ Completar    ☐ Eliminar
  ...
  ```
- Checkbox "Seleccionar todo / Deseleccionar todo" por pantalla.
- Guardar → `POST /api/roles/{id}/permissions`.

### 6. Integración en Usuario

- En `UserModal` (crear/editar) y `UserTable` (acción inline):
  - Select `<Role>` (opcional, "Sin rol").
  - Validación: 1 rol máx. por usuario.

### 7. Seed Inicial de Permisos

| Módulo | Permisos |
|--------|----------|
| **USUARIOS** | `USUARIOS_ACCESO`, `USUARIOS_LEER`, `USUARIOS_CREAR`, `USUARIOS_EDITAR`, `USUARIOS_BLOQUEAR`, `USUARIOS_DESBLOQUEAR`, `USUARIOS_CAMBIAR_PASS`, `USUARIOS_CAMBIAR_PASS_PROPIO`, `USUARIOS_ELIMINAR` |
| **ROLES** | `ROLES_ACCESO`, `ROLES_LEER`, `ROLES_CREAR`, `ROLES_EDITAR`, `ROLES_ASIGNAR_PERMISOS`, `ROLES_ELIMINAR` |
| **DASHBOARD** | `DASHBOARD_ACCESO` (home `/`) — por defecto true para autenticados |

**Total: 16 permisos** (9 USUARIOS + 6 ROLES + 1 DASHBOARD).

### 8. Patrón de Replicación para Nuevos Módulos

Al crear un módulo nuevo (ej: `REPORTES`):

1. **Definir permisos** en seed:
   - `REPORTES_ACCESO` (visibilidad menú + ruta `/reportes`)
   - `REPORTES_LEER`, `REPORTES_CREAR`, `REPORTES_EDITAR`, `REPORTES_ELIMINAR`, `REPORTES_EXPORTAR`...
2. **Agregar a `Permission` enum/catálogo** (migración Flyway).
3. **Frontend**: sidebar usa `hasPermission('REPORTES_ACCESO')`; botones usan `hasPermission('REPORTES_CREAR')`, etc.
4. **Backend**: endpoints nuevos validan `@PreAuthorize("hasAuthority('REPORTES_CREAR')")` cuando se active enforcement.
5. **Documentar** en este mismo ADR (sección 7) la nueva fila.

### 9. Migraciones Flyway

- `VXX__create_roles_permissions.sql`: tablas `role`, `permission`, `role_permission`.
- `VXX__seed_permissions.sql`: insert catálogo completo (sección 7).
- `VXX__add_role_to_user.sql`: `ALTER TABLE users ADD COLUMN role_id UUID REFERENCES role(id);` + índice único por usuario.

### 10. Roles por Defecto (Seed V5)

| Rol | Descripción | Permisos |
|-----|-------------|----------|
| **SUPER_ADMIN** | Acceso total al sistema | Todos los 16 permisos |
| **OPERADOR_USUARIOS** | Operador de usuarios con gestión completa | 9 permisos USUARIOS (ACCESO, LEER, CREAR, EDITAR, CAMBIAR_PASS, CAMBIAR_PASS_PROPIO, BLOQUEAR, DESBLOQUEAR, ELIMINAR) |
| **USUARIO** | Usuario básico sin permisos de administración | Solo `USUARIOS_CAMBIAR_PASS_PROPIO` (cambiar su propia contraseña) |

### 11. Enforcement (Implementado y Verificado)

- `SecurityConfig`: `@EnableMethodSecurity` habilitado; `authorizeHttpRequests` simplificado a solo `/api/auth/**`, `/api/health` públicos + `anyRequest().authenticated()`; delegación granular a `@PreAuthorize`.
- `@PreAuthorize("hasAuthority('...')")` en todos los endpoints de `UserController`, `RoleController`, `PermissionController`, `AuthController`.
- Frontend route guards + `hasPermission()` hook (pendiente frontend sync).
- **Tests de integración**: `SecurityIntegrationTest` valida 200/201/204 para autorizados, 403 Forbidden para permisos faltantes, 401 Unauthorized para sin token.

### 12. Integración JWT + Refresh Tokens (TD-002)

- **Access Token (JWT)**: Contiene `permissions[]` con códigos de permiso del usuario (desde `RolePermission` → `Permission.code`). Expiración 15 min.
- **Refresh Token (opaque)**: Rotación en cada uso, revocación en BD, detección de reutilización.
- **Login flow**: `/api/auth/login` valida credenciales → obtiene permisos del rol del usuario → genera token pair (access + refresh).
- **Refresh flow**: `/api/auth/refresh` valida refresh token en BD → obtiene usuario → regenera permissions desde rol actual → emite nuevo token pair.
- **Permisos en token**: Se obtienen dinámicamente en login/refresh desde `RolePermissionRepository` → reflejan cambios de rol/permisos en próximo refresh (máx 15 min cache en access token).

## Consecuencias

- **Ventajas**: Modelo único, extensible, evita contradicciones (1 rol/usuario), UI clara (acceso + acciones), replicable.
- **Riesgos**: Seed grande inicial; requiere disciplina al agregar módulos (actualizar ADR + seed).
- **Migración**: Usuarios existentes quedan sin rol (`roleId = null`) → "Sin rol" en UI.

## Referencias

- ADR-0004: Security Stateless PermitAll (estado actual con JWT).
- ADR-0001: Separación frontend/backend (contrato API).