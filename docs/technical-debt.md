# Technical Debt — Interveloz

> **Regla inquebrantable**: Solo se registra aquí la deuda técnica **explicitamente indicada por el usuario**. El agente no inventa, infiere, deduce ni agrega deuda por su cuenta.

---

## Deuda Técnica Registrada

| ID | Fecha | Descripción | Contexto / Origen | Estado |
|----|-------|-------------|-------------------|--------|
| TD-001 | 2026-11-12 | **Enforcement de permisos granular en backend**: Modelo de Roles/Permisos implementado (16 permisos, 3 roles) pero faltan anotaciones `@PreAuthorize` en controladores/servicios para validar permisos específicos (USUARIOS_CREAR, ROLES_EDITAR, etc.) | ADR-0004 & ADR-0009 | Pendiente |
| TD-002 | 2026-11-12 | **Gestión de sesión y JWT**: Tokens JWT duración fija 24h sin Refresh Tokens ni blacklisting/revocación en backend | ADR-0004 & ADR-0009 | Pendiente (problemas conocidos al implementar) |
| TD-003 | 2026-11-12 | **Reglas de linting para useEffect**: Agregar regla ESLint `exhaustive-deps` para detectar dependencias inestables en React y prevenir bucles infinitos (incidente con useAsync) | docs/lessons-learned.md | Pendiente (analizar pros/contras antes de implementar) |
| TD-004 | 2026-11-12 | **Estandarización patrón Fetch/Read**: Documentar separación estricta entre disparo de petición y lectura de datos en guías del repositorio | docs/lessons-learned.md | ✅ Completado (2026-11-13) |
| TD-005 | 2026-11-12 | **WebSocket para monitoreo de salud**: Tarea S4/T4 postergada en system-status-widget.md (WebSocket en /api/health/ws para push real-time). Actualmente polling 30s | odd/tasks/system-status-widget.md | Pendiente (no urgente, evaluar implementación real) |
| TD-006 | 2026-11-13 | **Configurabilidad de Estados y Columnas Kanban de Tareas**: Estados de tarea actualmente basados en constantes fijas (`PENDING`, `IN_PROGRESS`, `COMPLETED`). Hacer que las columnas/estados sean configurables dinámicamente por área/tablero en futuras iteraciones. | odd/tasks/gestor-tareas-base.md | Pendiente |

---

## **NO Deuda Técnica** (Decisiones Intencionales del Usuario)

| Tema | Decisión | Fecha | Nota |
|------|----------|-------|------|
| Montajes Bind / HMR deshabilitado (SMB/UNC) | No es deuda: decisión intencional de probar en ambiente real | 2026-11-12 | Propone crear MCP para conectar a PostgreSQL |
| Pruebas backend en PostgreSQL real (no H2) | No es deuda: decisión intencional para contemplar ambiente real | 2026-11-12 | ADR-0006 |
| Ausencia de modelo de negocio (entidades JPA) | No es deuda: foco en base sólida reutilizable antes que dominio | 2026-11-12 | Sin definición de negocio aún |

---

## Desglose de Tareas por Item

### TD-001: Enforcement de Permisos Granular en Backend

**Objetivo**: Activar y unificar el enforcement de `@PreAuthorize` en controladores, eliminar conflictos con `requestMatchers` en `SecurityConfig`, y crear pruebas de integración que verifiquen `403 Forbidden` para accesos no autorizados.

| Tarea | Descripción | Archivos Afectados | Criterio de Aceptación |
|-------|-------------|-------------------|------------------------|
| TD-001-T1 | Agregar `@EnableMethodSecurity` a `SecurityConfig` (o clase dedicada) para activar evaluación de `@PreAuthorize` | `SecurityConfig.java` | Spring evalúa anotaciones en controladores; test unitario confirma |
| TD-001-T2 | Revisar y simplificar `requestMatchers` en `SecurityConfig`: dejar solo reglas globales (`/api/auth/**`, `/api/health`, `anyRequest().authenticated()`) y delegar autorización granular a `@PreAuthorize` en controladores | `SecurityConfig.java` | No hay conflicto entre reglas URL y anotaciones; `PATCH /api/roles/{id}` responde 403 si falta `ROLES_EDITAR` aunque tenga `ROLES_CREAR` |
| TD-001-T3 | Verificar y completar `@PreAuthorize` en todos los endpoints de `UserController`, `RoleController`, `PermissionController`, `AuthController` según catálogo de 16 permisos (ADR-0009) | `UserController.java`, `RoleController.java`, `PermissionController.java`, `AuthController.java` | Cada endpoint tiene anotación exacta con el permiso requerido; sin duplicados ni permisos genéricos |
| TD-001-T4 | Crear pruebas de integración `SecurityIntegrationTest` con perfiles de usuario por rol (`SUPER_ADMIN`, `OPERADOR_USUARIOS`, `USUARIO`) que validen: 200 OK para permisos concedidos, 403 Forbidden para permisos faltantes | `src/test/java/.../SecurityIntegrationTest.java` (nuevo) | Suite pasa con 100% de combinaciones rol/endpoint cubiertas; ejecuta en `backend-test` contra PostgreSQL real |
| TD-001-T5 | Actualizar documentación: `docs/architecture.md` sección autorización, y `docs/decisions/ADR-0009-role-permission-model.md` nota de implementación completada | `docs/architecture.md`, `docs/decisions/ADR-0009-role-permission-model.md` | Documentación refleja estado real enforcement activo |

---

### TD-002: Gestión de Sesión y JWT (Refresh Tokens & Revocación)

**Objetivo**: Implementar Access Token (corta duración) + Refresh Token (larga duración con almacenamiento y revocación en BD), endpoints de refresh/logout, e interceptor frontend para renovación transparente.

| Tarea | Descripción | Archivos Afectados | Criterio de Aceptación | Estado |
|-------|-------------|-------------------|------------------------|--------|
| TD-002-T1 | Migración Flyway: crear tabla `refresh_tokens` (id, user_id, token_hash, expires_at, revoked_at, created_at, replaced_by_token_id) con índices | `src/main/resources/db/migration/V8__create_refresh_tokens.sql` | Migración aplica limpio en `interveloz` e `interveloz_test`; esquema soporta rotación y revocación | ✅ |
| TD-002-T2 | Entidad JPA `RefreshToken` + `RefreshTokenRepository` con métodos: `findByTokenHash`, `save`, `revokeAllForUser`, `revokeById` | `entity/RefreshToken.java`, `repository/RefreshTokenRepository.java` | Compila; repositorio inyectable y funcional en tests | ✅ |
| TD-002-T3 | Servicio `TokenService`: `generateTokenPair(user) -> (accessToken, refreshToken)`, `rotateRefreshToken(oldRefreshToken) -> (newAccessToken, newRefreshToken)`, `revokeRefreshToken(token)` | `service/TokenService.java` | Lógica de rotación y expiración probada unitaria; usa BCrypt para hash de refresh token | ✅ |
| TD-002-T4 | Endpoints en `AuthController`: `POST /api/auth/refresh` (body: refreshToken), `POST /api/auth/logout` (body: refreshToken) + validaciones | `AuthController.java` | `refresh` devuelve nuevo accessToken + nuevo refreshToken (rotación); `logout` revoca y devuelve 204 | ✅ |
| TD-002-T5 | Ajustar `JwtUtil`: access token expiración configurable corta (ej. 15 min), refresh token no es JWT (opaque string) | `JwtUtil.java`, `application.yml` | Configuración `app.jwt.access-expiration-ms`, `app.jwt.refresh-expiration-ms` | ✅ |
| TD-002-T6 | Frontend: interceptor en `services/apiClient.ts` que ante 401 por token expirado llama a `/api/auth/refresh` con refreshToken guardado (httpOnly cookie), reintenta petición original | `frontend/src/services/apiClient.ts` | Renovación transparente sin logout; si refresh falla → redirige a `/login` | ✅ |
| TD-002-T7 | Frontend: almacenamiento seguro de refreshToken (httpOnly cookie vía backend `Set-Cookie` en login/refresh) | `AuthController.java` (set-cookie), `frontend/src/services/auth.ts` | Refresh token no accesible por JS (XSS-safe); cookie `HttpOnly; SameSite=Strict` | ✅ |
| TD-002-T8 | Pruebas de integración: flujo login → access expira → refresh automático → request success; logout → refresh falla; revocación admin → access denegado | `src/test/.../AuthFlowIntegrationTest.java` | Suite backend pasa en `backend-test` | ✅ |
| TD-002-T9 | Actualizar `docs/architecture.md` y ADR-0004/0009 con nuevo modelo de tokens y decisiones de seguridad | `docs/architecture.md`, `docs/decisions/ADR-0004-security-stateless-permitall.md`, `docs/decisions/ADR-0009-role-permission-model.md` | Documentación refleja arquitectura final de tokens | ✅ |

---

## Historial de Cambios

| Fecha | Acción | Autorizado por |
|-------|--------|----------------|
| 2026-11-12 | Creación del archivo con items TD-001 a TD-005 y tabla de decisiones intencionales | Usuario |
| 2026-11-12 | Agregado desglose detallado de tareas TD-001 (5 tareas) y TD-002 (9 tareas) | Usuario |
| 2026-11-13 | TD-004 completado: Documentado patrón Fetch/Read Separation en `docs/architecture.md` y `AGENTS.md` | Usuario |