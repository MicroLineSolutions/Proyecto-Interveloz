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
