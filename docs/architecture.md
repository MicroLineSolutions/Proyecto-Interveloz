# Arquitectura — Interveloz (etapa 1)

## Vista general

```text
┌────────────┐  HTTPS (JSON)   ┌─────────────────┐   JDBC   ┌─────────────┐
│  frontend  │ ───────────────►|     backend     │─────────►| PostgreSQL  |
│ React/Vite │  Vite proxy /api│   Spring Boot   │  (JPA +  └─────────────┘
└────────────┘                 │                 │  Flowable tables)
                               │  REST · Security│
                               │  JPA · Flowable │
                               └─────────────────┘
```

- React **nunca** accede a PostgreSQL ni a Flowable: toda comunicación pasa por REST/JSON.
- Spring Boot concentra lógica de negocio, persistencia, seguridad, API REST e integración con Flowable y servicios externos.
- Flowable desacoplado: se usa exclusivamente como motor BPMN (`flowable-spring-boot-starter-process`, sin CMMN/DMN). Los datos de negocio vivirán en entidades propias (JPA), no en tablas de Flowable. Hoy no existe ninguna entidad de negocio.

## Responsabilidades por capa

### Backend (`com.interveloz`)

| Paquete | Responsabilidad |
| --- | --- |
| `config` | Beans de infraestructura: SecurityConfig (permitAll temporal), configuración de Flowable futura |
| `controller` | Adaptadores HTTP: delegan en servicios; **sin lógica de negocio ni acceso a repositorios** |
| `service` | Contratos (`HealthService`, `WorkflowService`) e implementaciones que orquestan Flowable |
| `dto` | Records para todo lo que entra o sale por la API (contrato único tipado) |
| `workflow` | Glue BPMN: constantes de claves de proceso; los servicios no importan clases de Flowable directamente aquí |
| `entity` / `repository` | Reservados para entidades y repositorios de negocio (vacíos a propósito en esta etapa) |
| `exception` | `NotFoundException` + `@RestControllerAdvice` con forma de error uniforme |

Endpoints vigentes: `/api/health`, `/api/workflows`, `/api/workflows/{processKey}`, `/api/tasks`, `/api/tasks/{taskId}/complete` (contrato JSON detallado en `README.md`).

- Validación: `spring-boot-starter-validation` está en el classpath; las reglas de dominio crecen con los primeros casos de negocio.
- Errores 4xx/5xx responden siempre `{"timestamp","status","error","message","path"}`.

### Frontend

- `services/api.ts`: único punto de contacto con la API (fetch tipado); los componentes no hacen llamadas HTTP directas.
- `hooks/useAsync.ts`: estado de carga/error reutilizable.
- `components/` (StatusBadge, DataCard): componentes visuales puros y reusables.
- `pages/IntegrationPage.tsx`: orquesta vía servicios y hooks; validación técnica de la cadena.
- Vite hace proxy de `/api` al backend (`BACKEND_ORIGIN`, `http://backend:8080` en Compose).

### Docker Compose

Servicios: `db` (PostgreSQL 18, healthcheck, volumen con datos), `backend` (build multi-stage: Maven + runtime JRE), `frontend` (servidor Vite en contenedor), `backend-test` (perfil `test`: suite de Maven contra PostgreSQL real). Configuración vía `.env` (`DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD` y puertos).

### Base de datos

- PostgreSQL 18 con dos bases: `interveloz` (aplicación) e `interveloz_test` (pruebas).
- Flowable crea y administra su propio esquema `ACT_*`; el backend corre con `ddl-auto: none`.
- Estrategia de migraciones para el esquema de negocio: ADR pendiente (candidato natural: Flyway).

## Estrategia de pruebas

- Suite backend en contenedor (`backend-test`), perfil `test`, contra PostgreSQL real — ver ADR-0006.
- Pruebas vigentes: ciclo de vida del proceso demo (start → task → complete → end), health 200 + forma, 404 + forma de error.
- Frontend: validez de tipos con `tsc -b && vite build` dentro del contenedor.

## Pendiente (intencionadamente fuera de esta etapa)

Autenticación real y usuarios, roles, esquema de negocio, contratos/PQRS/incidencias, reportes, integraciones externas — restricciones explícitas del usuario para esta etapa.

## Modelo de Autorización (Diseño — ADR-0009)

El modelo de roles y permisos está documentado en [ADR-0009](../decisions/ADR-0009-role-permission-model.md). Resumen:

- **Permisos maestros** (catálogo inmutable): `code` = `<MODULO>_<ACCION>` (ej: `USUARIOS_CREAR`, `USUARIOS_ACCESO`).
- **Dos capas**: `*_ACCESO` (visibilidad menú + guarda ruta) + acciones granulares (`CREAR`, `EDITAR`, `BLOQUEAR`, etc.).
- **1 rol por usuario** (`User.roleId` FK único) → evita contradicciones.
- **API**: CRUD roles, asignación permisos a rol, asignación rol a usuario, catálogo read-only.
- **Frontend**: pantalla `/roles` con modal árbol por pantalla; selector de rol en `UserModal`/`UserTable`.
- **Patrón de replicación**: cada nuevo módulo añade sus permisos al seed y sigue la misma UI/endpoint.
- **Enforcement real**: **ACTIVO** — `@EnableMethodSecurity` habilitado en `SecurityConfig`; `@PreAuthorize("hasAuthority('...')")` en todos los endpoints; pruebas de integración en `SecurityIntegrationTest` validan 200/403/401.

## Gestión de Sesión y JWT (TD-002)

El modelo de tokens implementa **Access Token (corta duración)** + **Refresh Token (larga duración con rotación y revocación en BD)**.

### Access Token (JWT)
- **Expiración**: 15 minutos (configurable via `app.jwt.access-expiration-ms`, default 900000 ms)
- **Contenido**: `sub` (email), `fullName`, `permissions` (lista de códigos), `jti`, `iat`, `exp`
- **Firma**: HS256 con secret configurable (`app.jwt.secret`)
- **Transporte**: Header `Authorization: Bearer <token>`
- **Almacenamiento frontend**: `localStorage` (solo access token)

### Refresh Token (Opaque String)
- **Expiración**: 7 días (configurable via `app.jwt.refresh-expiration-ms`, default 604800000 ms)
- **Formato**: String aleatorio opaco (no JWT) — `UUID + UUID` (72 chars)
- **Almacenamiento BD**: Tabla `refresh_tokens` con columnas:
  - `token_hash`: BCrypt hash del token raw (verificación)
  - `token_lookup`: SHA-256 del token raw (lookup O(1))
  - `expires_at`, `revoked_at`, `replaced_by_token_id` (rotación)
- **Transporte**: Cookie `HttpOnly; SameSite=Strict; Path=/api/auth` (inaccesible a JS → XSS-safe)
- **Rotación**: Cada uso de `/api/auth/refresh` revoca el token anterior y emite uno nuevo
- **Detección de reutilización**: Si se detecta uso de token ya rotado → revoca **todos** los tokens del usuario (posible robo)
- **Revocación admin**: `TokenService.revokeAllForUser(userId)` invalida todas las sesiones del usuario

### Endpoints de autenticación
| Endpoint | Método | Descripción |
|---|---|---|
| `/api/auth/login` | POST | Credenciales email/password → access token (body) + refresh token (cookie) |
| `/api/auth/refresh` | POST | Cookie refresh token → nuevo access token (body) + nuevo refresh token (cookie rotado) |
| `/api/auth/logout` | POST | Cookie refresh token → revoca token en BD + limpia cookie (Max-Age=0) |
| `/api/auth/me` | GET | Access token → info usuario actual (email, fullName, role) |

### Frontend: Renovación automática (Interceptor)
- `services/apiClient.ts` envuelve `fetch` y maneja 401:
  1. Detecta 401 en petición autenticada
  2. Llama a `/api/auth/refresh` (cookie se envía automáticamente con `credentials: 'include'`)
  3. Guarda nuevo access token en `localStorage`
  4. Reintenta petición original con nuevo token
  5. Si refresh falla (401/403) → limpia token y redirige a `/login`
- Prevención de condiciones de carrera: flag `isRefreshing` + cola de peticiones pendientes
- `services/auth.ts`: `login()`, `refresh()`, `logout()`, `me()` usan `credentials: 'include'`

## Patrón Fetch / Read Separation en Frontend (TD-004)

**Regla obligatoria para todo componente React que consuma APIs vía `useAsync` / `fetchWithAuth`.**

### Problema que previene
Mezclar en un mismo `useEffect` la **ejecución de la petición** (`run()`) y la **lectura de la respuesta** (`data`) causa **bucles infinitos de peticiones HTTP** (DoS accidental). El incidente del 2026-11-06 saturó la BD con `GET /api/users` cada segundo por esta causa.

### Patrón correcto: dos `useEffect` independientes

```tsx
// ❌ INCORRECTO — Bucle garantizado
useEffect(() => {
  if (usersResult.data) {
    procesar(usersResult.data);
  }
  usersResult.run();
}, [usersResult.data]); // ← data cambia al llegar respuesta → run() de nuevo → bucle

// ✅ CORRECTO — Separación estricta

// 1. FETCH: solo dispara la petición; depende SOLO del disparador real
useEffect(() => {
  if (!userEmail) return;       // disparador: login/logout, navegación, etc.
  void usersResult.run();       // usa .run (useCallback estable), NO el objeto result
}, [userEmail, usersResult.run]);

// 2. READ: solo lee y procesa data; NUNCA llama a run()
useEffect(() => {
  if (!usersResult.data) return;
  const user = usersResult.data.users.find(u => u.email === userEmail);
  setCurrentUser(user);
}, [usersResult.data, userEmail]); // ✅ reacciona a data, no re-dispara fetch
```

### Tabla de referencia rápida

| ❌ Evita como dependencia de `useEffect` que llama a `run()` | ✅ Usa en su lugar |
|-------------------------------------------------------------|-------------------|
| `result` (objeto completo de `useAsync`)                    | `result.run` (memoizado por `useCallback`) |
| `result.data`                                               | Separar en dos effects: fetch + read |
| `() => fn()` inline                                         | `useCallback(fn, [])` fuera del effect |
| `result.loading`, `result.error` (si dispara `run()`)       | No usar como disparadores de fetch |

### Reglas de oro

1. **Un `useEffect` = una responsabilidad**: o dispara fetch, o lee data. Nunca ambas.
2. **`result.run` es estable**: es `useCallback(() => ..., [])`. Úsalo como dependencia del effect de FETCH.
3. **El efecto de FETCH depende de eventos reales**: cambio de ruta, login, click del usuario, `userEmail`, etc. **Nunca de `data`**.
4. **El efecto de READ no tiene efectos colaterales**: solo deriva estado local, muestra UI, navega (si es error 404/403). No llama a `run()`, `mutate()`, `fetch()`.

### Dónde aplicar

- Todo componente que use `useAsync` / `hooks/useAsync.ts`
- Todo componente que use `services/apiClient.ts` directo
- Páginas: `UsersPage`, `RolesPage`, `DashboardPage`, `SystemStatusPage`, etc.
- Layouts: `DashboardLayout` (resolución de `currentUserId`)
