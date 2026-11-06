# Interveloz

Base técnica de la plataforma empresarial Interveloz. Esta primera etapa **no contiene funcionalidades de negocio**: entrega solo la estructura técnica ejecutable y verificada.

```text
PostgreSQL → Spring Boot 4 (REST + Security + JPA + Flowable BPMN) → React (Vite + TS)
```

## Stack

| Componente | Versión |
| --- | --- |
| Java / Spring Boot | 21 / 4.0.9 |
| Flowable (solo motor BPMN) | 8.0.0 |
| Base de datos | PostgreSQL 18 (contenedor) |
| Frontend | React 19 / TypeScript 5.9 / Vite 7 |
| Toolchain | Docker + Docker Compose (no hay JDK/Maven locales ni se requieren) |

Detalles y justificación de cada elección: `docs/decisions/`.

## Modelo de desarrollo

El proyecto se desarrolla de forma **iterativa, incremental y guiada por especificación**: primero se documenta qué debe hacer el sistema —con criterios de aceptación ejecutables— y después se escribe el código que lo cumple. **La documentación es la fuente de verdad.** Si el código no cumple lo especificado, se corrige el código; si la especificación estaba mal, se vuelve a diseño antes de tocar el código. Cada ciclo entrega una porción terminada y verificada de punta a punta.

Norma completa y vinculante: [`docs/process/development-model.md`](docs/process/development-model.md). Mapa operativo del arnés (agentes, subagentes, skills, verificación y gates): [`docs/process/workflow.md`](docs/process/workflow.md). Reglas para agentes: [`AGENTS.md`](AGENTS.md).

## Requisitos

Solo se necesitan: **Docker Desktop** (o Motor Docker + Compose) y **Git**.

## Arranque rápido

```powershell
# 1. Configuración (opcional; si no existe .env se usan los defaults de desarrollo)
Copy-Item .env.example .env

# 2. Levantar todo (frontend, backend, PostgreSQL)
docker compose up -d
# La primera vez el backend se compila dentro de Docker; tarda varios minutos
# (descarga dependencias de Maven). Compilaciones posteriores usan caché.

# 3. Verificar la cadena completa
#    - Frontend (React): http://localhost:5173
#    - API (Spring Boot): http://localhost:8080/api/health
docker compose ps
```

## Comandos comunes

```powershell
docker compose up -d                    # levantar todo
docker compose build backend            # recompila el backend tras cambiar Java
docker compose build frontend           # recompila el frontend tras cambiar React/TS
docker compose logs -f backend          # logs del backend
docker compose down                     # parar (los datos de PostgreSQL persisten en volumen)
docker compose down -v                  # parar Y borrar el volumen de datos (destructivo)
```

## Pruebas

La suite de pruebas se ejecuta dentro de un contenedor dedicado **contra una base de datos real de PostgreSQL** (`interveloz_test`, no H2) — motivo: [ADR-0006](docs/decisions/ADR-0006-tests-against-real-postgresql.md).

```powershell
# crear la base de datos de pruebas (idempotente)
powershell -ExecutionPolicy Bypass -File scripts\db-init-test.ps1

# ejecutar la suite completa
docker compose --profile test run --build --rm backend-test
# exit 0 = verde
```

## Prueba técnica de Flowable (etapa 1)

El proceso demo `demoReview` se despliega automáticamente al arrancar. Flujo de verificación:

```powershell
# 6.1 el motor está vivo
Invoke-RestMethod http://localhost:8080/api/health

# 6.2 definiciones de proceso desplegadas
Invoke-RestMethod http://localhost:8080/api/workflows

# 6.3 iniciar una instancia
$start = Invoke-RestMethod -Method Post -Uri http://localhost:8080/api/workflows/demoReview -ContentType "application/json" -Body '{}'

# 6.4 consultar sus tareas
Invoke-RestMethod http://localhost:8080/api/tasks

# 6.5 completar la tarea del endpoint REST
$taskId = (Invoke-RestMethod http://localhost:8080/api/tasks).tasks[0].taskId
Invoke-RestMethod -Method Post -Uri "http://localhost:8080/api/tasks/$taskId/complete" -ContentType "application/json" -Body '{}'
# => { "completed": true, "processEnded": true }
```

Los mismos controles existen en la página del frontend (`http://localhost:5173`).

## API (etapa 1)

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/health` | Estado de base de datos y del motor Flowable |
| GET | `/api/workflows` | Definiciones de proceso desplegadas |
| POST | `/api/workflows/{processKey}` | Iniciar instancia de proceso (cuerpo opcional `{"variables":{...}}`) |
| GET | `/api/tasks` | Tareas de usuario activas |
| POST | `/api/tasks/{taskId}/complete` | Completar tarea (cuerpo opcional `{"variables":{...}}`) |
| GET | `/api/permissions` | Catálogo plano de permisos |
| GET | `/api/permissions/by-screen` | Permisos agrupados por pantalla |
| GET | `/api/roles` | Listado paginado de roles |
| GET | `/api/roles/{id}` | Detalle de rol con sus permisos |
| POST | `/api/roles` | Crear rol |
| PATCH | `/api/roles/{id}` | Actualizar rol |
| DELETE | `/api/roles/{id}` | Eliminar rol (valida 0 usuarios) |
| GET | `/api/roles/{id}/permissions` | Permisos asignados a un rol |
| POST | `/api/roles/{id}/permissions` | Asignar permisos a un rol |
| PATCH | `/api/users/{id}/role` | Asignar/remover rol a usuario |
| GET | `/api/users/{id}/role` | Obtener rol actual de usuario |

## Estructura del repositorio

```text
backend/    Spring Boot (config/controller/dto/entity/repository/service/workflow/exception)
frontend/   React + TypeScript + Vite (components/pages/layouts/services/hooks/types)
docker/     scripts de inicialización de la base de datos
scripts/    utilidades para operadores
docs/       arquitectura, decisiones (ADRs) y modelo de desarrollo
odd/        registro de trabajo por etapas (metadatos del agente, no se lanzan en producción)
```

## Estado de la etapa y limitaciones conocidas

- Autenticación: Spring Security está configurado como `permitAll` TEMPORAL ([ADR-0004](docs/decisions/ADR-0004-security-stateless-permitall.md)). Atención: cualquier host de la red puede usar la API hasta integrar la real.
- **Roles y Permisos (configuración visual)**: Implementado modelo completo de roles con permisos granulares por acción (ACCESO + CREAR, EDITAR, BLOQUEAR, CAMBIAR_PASS, CAMBIAR_PASS_PROPIO, etc.), un rol por usuario, UI en `/roles` (tabla, modales, árbol de permisos), selector de rol en usuario, sidebar con Dashboard/Usuarios/Roles. 3 roles por defecto: SUPER_ADMIN, OPERADOR_USUARIOS, USUARIO. Backend enforcement NO implementado (permitAll permanece).
- No hay hot-reload de frontend**: este repositorio vive en una unidad de red y Docker Desktop no puede realizar bind-mounts de rutas SMB/UNC; los contenedores se ejecutan desde las fuentes integradas en la imagen. Recompilar con `docker compose build frontend` después de los cambios. Ver: [ADR-0005](docs/decisions/ADR-0005-dockerized-dev-environment.md).
- Estrategia de migraciones de base de datos para el código de negocio pendiente de decisión ([ADR-0006](docs/decisions/ADR-0006-tests-against-real-postgresql.md) aborda solo el esquema de Flowable).
