# ADR-0008: CI/CD con Runner Self-Hosted y Despliegue Idempotente en Servidor Local

## Contexto

El proyecto Interveloz (etapa 1) requiere un pipeline de integración y despliegue continuo que:

1. Ejecute validaciones (tests de integración contra PostgreSQL real) antes de cualquier actualización.
2. Despliegue automáticamente a un servidor de pruebas local tras push a `main`.
3. Permita despliegue manual bajo demanda.
4. No exponga el servidor a Internet vía SSH entrante.
5. Mantenga secretos y configuración sensible fuera del repositorio Git.
6. Preserve los datos de PostgreSQL entre despliegues (sin `down -v`).
7. Sea operable por el equipo sin dependencia de infraestructura cloud externa.

## Decisión

Implementar un workflow de GitHub Actions (`.github/workflows/deploy-test.yml`) que se ejecute en un **self-hosted runner** instalado en el propio servidor de pruebas, con las siguientes características:

- **Trigger**: `push` a `main` y `workflow_dispatch`.
- **Runner labels**: `self-hosted`, `linux`, `interveloz-test` (evita ejecuciones accidentales en otros runners).
- **Concurrency**: Grupo `deploy-test-server` con `cancel-in-progress: false` (evita despliegues concurrentes).
- **Configuración**: Archivo `.env` persistente en `/opt/interveloz/.env` fuera del workspace, referenciado mediante `docker compose --env-file`.
- **Validación previa**: Ejecución obligatoria de `backend-test` (suite Maven contra PostgreSQL real) antes de `build`/`up`.
- **Despliegue**: `docker compose build` + `docker compose up -d --remove-orphans` (idempotente, preserva volúmenes).
- **Health checks post-despliegue**: Comprobación real de `/api/health` (HTTP 200 + JSON `status:UP`) y frontend (HTTP 200 en `/`).
- **Sin limpieza destructiva**: No `docker image prune`, no `down -v`, no eliminación de `db-data`.

## Alternativas Consideradas

| Alternativa | Ventajas | Desventajas | Decisión |
|-------------|----------|-------------|----------|
| GitHub Actions hosted runners + SSH al servidor | Sin mantenimiento de runner | Requiere SSH entrante expuesto; credenciales SSH en secrets; latencia; complejidad de llaves | **Rechazada** (violación de requisito de no SSH entrante) |
| GitHub Actions hosted runners + webhook / API en servidor | Desacoplado | Requiere servicio expuesto, autenticación, mantenimiento de endpoint | **Rechazada** (superficie de ataque, complejidad) |
| Self-hosted runner en servidor (elegida) | Sin SSH entrante; runner inicia conexión saliente; acceso local a Docker; simple | Requiere mantener runner actualizado; recurso local consumido | **Aceptada** |
| ArgoCD / Flux / GitOps operator | GitOps nativo, rollback declarativo | Overhead de instalación (K8s o cluster); curva de aprendizaje; excesivo para etapa 1 | **Rechazada** (prematuro) |
| Docker Compose `pull` + `up` desde registry | Separación build/deploy | Requiere registry privado, autenticación, gestión de tags; etapa 1 construye en servidor | **Rechazada** (complejidad innecesaria ahora) |

## Consecuencias

### Positivas
- **Seguridad**: No hay puertos de entrada expuestos; secretos solo en archivo local del servidor.
- **Simplicidad**: Un solo workflow, comandos Docker Compose estándar, sin herramientas adicionales.
- **Idempotencia**: `up -d` recrea solo contenedores cambiados; volúmenes intactos.
- **Trazabilidad**: Cada despliegue vinculado a commit SHA y run de GitHub Actions.
- **Control manual**: `workflow_dispatch` permite re-desplegar sin nuevos commits.

### Negativas / Riesgos
- **Runner como SPOF**: Si el runner está caído, no hay despliegues. Mitigación: monitorizar runner (`systemd`, alertas).
- **Entorno de build en servidor**: Compilación Maven consume recursos (CPU/RAM) en el servidor de pruebas. Aceptable en etapa 1.
- **Dependencia de Docker Compose V2**: Requiere `docker compose` (plugin), no `docker-compose` (Python deprecado).
- **Gestión manual de `.env`**: El administrador debe crear y mantener `/opt/interveloz/.env`. No hay sincronización automática.

### Neutrales
- El workflow hace checkout en el workspace efímero del runner (`_work/...`), no mantiene un clon permanente aparte.
- Los puertos de health check se leen parseando `/opt/interveloz/.env` en el step (no dependen de `export` en shell).

## Validación

- Workflow sintácticamente válido (YAML, esquema GitHub Actions).
- Health checks verifican estado real de la aplicación, no solo que Docker reporte "running".
- Tests de integración ejecutados en contenedor aislado (`backend-test`) contra BD real antes de tocar servicios productivos.

## Próximos Pasos (Fuera de Alcance de esta ADR)

- Automatizar rotación/actualización del runner (GitHub Actions Runner Controller, o script periódico).
- Implementar estrategia de limpieza de imágenes Docker (mantenimiento programado, no en pipeline).
- Evaluar GitOps (ArgoCD/Flux) cuando la arquitectura escale a múltiples entornos o Kubernetes.
- Añadir notificaciones (Slack, email, webhook) en éxito/fallo del workflow.