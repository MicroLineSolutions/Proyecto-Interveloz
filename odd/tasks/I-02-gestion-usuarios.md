# Feature: I-02 Gestión de Usuarios

**Branch:** `feature/gestion-usuarios`  
**Objetivo:** CRUD de usuarios con listado, creación, bloqueo/desbloqueo masivo y cambio de contraseña, sin eliminación por trazabilidad.  
**Entrega:** PR único (~400 líneas autor), estrategia `ask-on-risk`  
**Runner pruebas backend:** `docker compose --profile test run --build --rm backend-test`  
**Runner pruebas frontend:** `docker run --rm --network none interveloz-frontend npm run build`

---

## Specs

### S1 - Entidad y Repositorio
**Alcance:** Backend  
**Criterio:** La entidad `User` ya existe con campos: `id` (UUID), `email` (unique), `password_hash`, `full_name`, `enabled` (boolean), `created_at`, `updated_at`. El repositorio `UserRepository` extiende `JpaRepository<User, UUID>` con `findByEmail`. No se requieren cambios en entidad ni repositorio.

### S2 - DTOs de Usuario (backend)
**Alcance:** Backend - `dto/`
**Criterio:** Crear records inmutables:
- `UserDto`: `id`, `email`, `fullName`, `enabled`, `createdAt`, `updatedAt`
- `CreateUserRequest`: `email`, `password`, `fullName` (validación: email único, password ≥ 8 chars con mayúscula, minúscula, número, símbolo, fullName no vacío)
- `UpdateUserRequest`: `fullName` (opcional), `enabled` (opcional)
- `ChangePasswordRequest`: `currentPassword`, `newPassword` (validación: newPassword ≥ 8 chars con mayúscula, minúscula, número, símbolo, distinto al actual)
- `BulkActionRequest`: `userIds` (List<UUID>), `action` (enum: `LOCK`, `UNLOCK`) — **sin CHANGE_PASSWORD** (individual only)
- `UserListRequest`: `page` (int, default 0), `size` (int, default 10, max 100), `sortBy` (string, default "createdAt"), `sortDir` (enum: `asc`, `desc`, default "desc"), `filterEmail` (string, opcional), `filterName` (string, opcional), `filterEnabled` (boolean, opcional)
- `UserListResponse`: `users` (List<UserDto>), `total` (long), `page` (int), `size` (int), `totalPages` (int)

### S3 - UserService
**Alcance:** Backend - `service/`
**Criterio:** Clase `UserService` con métodos:
- `findAll(UserListRequest): UserListResponse` — lista paginada, ordenable (email, fullName, enabled, createdAt), filtrable (email contains, fullName contains, enabled exact), por `createdAt` desc default
- `create(CreateUserRequest): UserDto` — hashea password con BCrypt, verifica email único, persiste, retorna DTO sin password
- `update(UUID id, UpdateUserRequest): UserDto` — actualiza campos permitidos, verifica email único si cambia, 404 si no existe
- `changePassword(UUID id, ChangePasswordRequest): void` — verifica currentPassword con BCrypt, hashea newPassword, 400 si no coincide, 404 si no existe
- `bulkAction(BulkActionRequest): BulkActionResult` — ejecuta acción en lote (LOCK/UNLOCK), retorna `BulkActionResult{ successful: List<UUID>, failed: Map<UUID, String> }`, transaccional, omite usuarios inexistentes en failed
- `findById(UUID id): UserDto` — 404 si no existe

### S4 - UserController (REST)
**Alcance:** Backend - `controller/`
**Criterio:** `UserController` @RestController @RequestMapping("/api/users") con endpoints:
- `GET /api/users` → `UserListResponse` (200) — query params: `page`, `size`, `sortBy`, `sortDir`, `filterEmail`, `filterName`, `filterEnabled`
- `POST /api/users` → `UserDto` (201) — valida `@Valid CreateUserRequest`
- `GET /api/users/{id}` → `UserDto` (200) / 404
- `PATCH /api/users/{id}` → `UserDto` (200) / 404 / 400
- `POST /api/users/{id}/change-password` → 204 / 400 / 404
- `POST /api/users/bulk-action` → `BulkActionResult` (200) — valida `@Valid BulkActionRequest` (solo LOCK/UNLOCK)
- Errores: contrato S4 unificado (`ApiError` con timestamp, status, error, message, path)

### S5 - Validación y Seguridad
**Alcance:** Backend
**Criterio:**
- `@Valid` + Bean Validation en DTOs (`@Email`, `@NotBlank`, `@Size(min=8)`, `@Pattern(regexp="^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&]).{8,}$")` para password compleja)
- `GlobalExceptionHandler` existente captura `MethodArgumentNotValidException` → 400 con detalles
- `ConstraintViolationException` (email único) → 409 con mensaje claro
- Endpoints requieren autenticación JWT (Spring Security stateless), excepto health
- Solo usuarios autenticados pueden acceder; sin roles diferenciados en esta etapa

### S6 - Página de Usuarios (Frontend)
**Alcance:** Frontend - `pages/UsersPage.tsx`
**Criterio:** Pantalla accesible en `/usuarios` con:
- Header: título "Usuarios", botón primario "Agregar usuario" (abre modal creación)
- Barra de filtros: inputs Email, Nombre, select Estado (Todos/Habilitado/Deshabilitado), botón "Filtrar" / "Limpiar"
- Tabla responsive con columnas: Email, Nombre, Estado (badge habilitado/deshabilitado), Fecha creación, Acciones
- Cabeceras de tabla clickeables para ordenar (email, fullName, enabled, createdAt) — indicador visual asc/desc
- Paginación server-side: info "Mostrando X-Y de Z", botones Anterior/Siguiente, selector tamaño página (10/25/50)
- Checkbox por fila + checkbox en header para selección múltiple
- Barra de acciones masivas (visible cuando hay selección): botones "Bloquear", "Desbloquear" (sin cambio password masivo)
- Modal creación: formulario con Email, Nombre completo, Contraseña, Confirmar contraseña (validación cliente + servidor, indicador complejidad password)
- Modal cambio contraseña (individual): Contraseña actual, Nueva contraseña, Confirmar nueva
- Toasts/notificaciones para éxito/error
- Estados: loading (skeleton), error, vacío
- Respeta diseño actual: `card`, `stats-grid`, `widget-grid`, `badge`, `btn-primary`, `btn-secondary`, `input`, spacings, tipografía Manrope, colores navy/gold/slate

### S7 - Integración Menú y Navegación
**Alcance:** Frontend - `layouts/DashboardLayout.tsx`
**Criterio:**
- Añadir item "Usuarios" en `navItems` con icono de usuarios, path `/usuarios`
- Breadcrumb automático funciona (ya implementado en `DashboardLayout`)
- Ruta protegida: redirige a `/login` si no hay token JWT

### S8 - Servicios API Frontend
**Alcance:** Frontend - `services/api.ts` + `types/api.ts`
**Criterio:**
- Tipos TypeScript espejo de DTOs backend (`UserDto`, `CreateUserRequest`, `UpdateUserRequest`, `ChangePasswordRequest`, `BulkActionRequest`, `BulkActionResult`, `UserListRequest`, `UserListResponse`)
- Funciones: `getUsers(request: UserListRequest)`, `createUser()`, `updateUser()`, `changePassword()`, `bulkActionUsers()`
- Usan `apiRequest` existente con manejo de errores `ApiRequestError`

### S9 - Componentes Reutilizables
**Alcance:** Frontend - `components/`
**Criterio:**
- `UserTable.tsx`: tabla con selección, ordenación por columnas (click en cabecera), paginación server-side (info, botones prev/next, page size selector), estados loading/error/vacío
- `UserFilterBar.tsx`: barra de filtros (email, nombre, estado) con botones filtrar/limpiar
- `Pagination.tsx`: componente reutilizable paginación server-side
- `UserModal.tsx`: modal genérico para crear/editar/cambiar password (headless, accesible, focus trap, ESC para cerrar, backdrop click)
- `ConfirmDialog.tsx`: diálogo confirmación acciones destructivas (bloquear/desbloquear masivo)
- Reutilizan clases CSS existentes: `card`, `input`, `btn-primary`, `btn-secondary`, `badge`, `modal-overlay`, `modal-content`

### S10 - Pruebas Backend
**Alcance:** Backend - `src/test/`
**Criterio:**
- `UserServiceTest`: crear, listar, actualizar, cambio password, bulk actions (LOCK/UNLOCK/CHANGE_PASSWORD), validaciones, errores (email duplicado, not found, password incorrecto)
- `UserControllerTest` (MockMvc): endpoints REST, códigos HTTP, serialización JSON, validación Bean Validation
- Cobertura ≥ 80% en `UserService` y `UserController`
- Ejecutan contra PostgreSQL real (perfil test), NO H2

### S11 - Pruebas Frontend (Build + TypeCheck)
**Alcance:** Frontend
**Criterio:**
- `npm run build` (tsc -b + vite build) exit code 0
- `npm run lint` si existe, sin errores
- TypeScript strict mode sin errores
- Verificación visual manual en móvil y desktop (responsive tabla, modales, breadcrumb)

---

## Tasks

| ID | Specs | Ruta | Commit |
|----|-------|------|--------|
| T1 | S2, S3 | Delegated (writer) | — |
| T2 | S4, S5 | Delegated (writer) | — |
| T3 | S10 | Delegated (writer) | — |
| T4 | S8, S9 | Inline | — |
| T5 | S6 | Delegated (writer) | — |
| T6 | S7 | Inline | — |
| T7 | S11 | Inline | — |

---

## Log

**L1** (2026-11-05): Solicitud usuario - CRUD gestión usuarios con listado, creación modal, bloqueo/desbloqueo masivo, cambio password, sin eliminación, menú lateral, breadcrumb, diseño consistente.

**L2** (2026-11-05): Decisiones usuario:
- Password: complejidad obligatoria (mayúscula, minúscula, número, símbolo, min 8 chars)
- Paginación: server-side (backend)
- Ordenación: por columnas email, nombre, estado, fecha
- Filtros: email, nombre, estado
- Cambio password: solo individual (no masivo)