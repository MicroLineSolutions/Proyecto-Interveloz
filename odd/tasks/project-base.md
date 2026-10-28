# Feature: Etapa 1 — Base técnica ejecutable (Interveloz)

Objective: initialize the technical foundation of the Interveloz enterprise application — no business features. Deliver an executable base where PostgreSQL → Spring Boot → Flowable → REST API → React all run in Docker Compose and communicate.
Branch: `main` (new repo, no remote yet; push/PR = user decision).
Delivery strategy: work-unit commits on `main`, no push until user asks.
Test runner: backend JUnit 5 via Maven (executed inside Docker — there is NO local JDK/Maven by explicit user decision; all backend/frontend build & run happens in containers). Frontend: `vite build` inside container.

## Specs

S1 — Top-level layout as the user specified verbatim:
```
frontend/    React + TypeScript, Vite
backend/     Spring Boot, REST API, Spring Security, JPA/Hibernate, Flowable
database/    PostgreSQL
docs/        documentación técnica, decisiones arquitectónicas
```
(User tree labeled `database/ PostgreSQL`; concrete outcome: PostgreSQL provided as a Compose service + config, no local install.)

S2 — Stack and versions: Spring Boot **4.0.9** (aligned with Flowable 8, which ships without Spring Boot 3 support), Flowable **8.0.0** (`flowable-spring-boot-starter-process` ONLY — BPMN engine; no CMMN/DMN), Java **21**, PostgreSQL (image `postgres:18-alpine` or 17 if pull fails), React **~19 / TypeScript ~5.9 / Vite ~7**, Maven via multi-stage Docker (no local Maven).

S3 — Backend package structure (user spec, package root `com.interveloz`):
```
backend/src/main/java/com/interveloz/
  config/ controller/ dto/ entity/ repository/ service/ workflow/ exception/
backend/src/main/resources/application.yml
backend/src/main/resources/processes/   (BPMN processes live here)
```

S4 — REST endpoints, exactly as proposed by the user (verified reasonable before implementing):
```
GET  /api/health
GET  /api/workflows
POST /api/workflows/{processKey}
GET  /api/tasks
POST /api/tasks/{taskId}/complete
```
JSON contract (both frontend and backend workers must match it):
- `GET /api/health` → 200 `{"status":"UP","components":{"database":"UP","flowable":"UP"}}`; 503 with any component `"DOWN"`.
- `GET /api/workflows` → 200 `{"processes":[{"key":"demoReview","name":"Demo review process","version":1,"deployed":true}]}` (deployed process definitions from RepositoryService).
- `POST /api/workflows/{processKey}` → 201 `{"instanceId":"…","processKey":"demoReview","startedAt":"…"}`; optional body `{"variables":{…}}` (else `{}`); 404 unknown key.
- `GET /api/tasks` → 200 `{"tasks":[{"taskId":"…","name":"Review request","processInstanceId":"…","processKey":"demoReview","created":"…"}]}` (active user tasks).
- `POST /api/tasks/{taskId}/complete` → 200 `{"taskId":"…","completed":true,"processEnded":true}`; optional body `{"variables":{…}}`; 404 unknown task.
- Error shape for 4xx/5xx: `{"timestamp","status","error","message","path"}` via `@RestControllerAdvice`.

S5 — DB config via environment variables only (no secrets in code): `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`.

S6 — Flowable constraints (user words, binding): "los datos de negocio deben permanecer en nuestras propias entidades y tablas. No utilizar Flowable como sustituto de la base de datos de negocio"; "Flowable debe permanecer desacoplado de la lógica de negocio tanto como sea razonablemente posible". This stage: zero business entities; Flowable manages only its own tables; `workflow/` package exists for future process-facing glue.

S7 — Docker Compose raises PostgreSQL "de manera reproducible": named volume for data, healthcheck (`pg_isready`), credentials from `.env` (example committed as `.env.example`, `.env` git-ignored).

S8 — Architecture principles (user list, binding): SOLID, low coupling/high cohesion, DTOs for API, input validation (`spring-boot-starter-validation`), centralized error handling, env-based config, no secrets in code, no business logic in controllers, no repository access from controllers, no business logic inside React components, reusable components, services separated from visual components.

S9 — Spring Security included but temporary: permit all `/api/**`, stateless, CSRF disabled for this stage only (ADR documents that real auth is a later stage — user explicitly deferred advanced auth).

S10 — Technical demo process, minimal — prove all 6 user points:
"1. Spring Boot inicia correctamente. 2. Flowable se inicializa. 3. Un proceso BPMN puede desplegarse. 4. Spring Boot puede iniciar una instancia del proceso. 5. Spring Boot puede consultar sus tareas. 6. Una tarea puede completarse mediante un endpoint REST."
BPMN: `src/main/resources/processes/demo-review.bpmn20.xml`, process key `demoReview`, name "Demo review process", start → single user task "Review request" (unassigned) → end. Auto-deployed by the Flowable starter from `classpath:/processes/`.

S11 — Backend tests (run inside Docker): one `@SpringBootTest` (test profile with in-memory H2, Flowable schema update on) proving start-instance → find task → complete → instance ends; one MockMvc test for `/api/health` 200 + shape; one MockMvc test proving unknown `processKey` returns 404 with the error shape. NOTE (test-first exception): no local JDK exists, so RED cannot be observed by the writer; the parent observes GREEN/RED by running the suite in Docker and fixes until green.

S12 — Frontend structure (user proposal): React + TS + Vite prepared for an enterprise app, no monolithic component; `src/{components,pages,layouts,services,hooks,types}`. Deviation documented in ADR: no router library and no `routes/` directory yet (single technical page; router justifiable only when real pages exist). Minimal integration page: shows health status + deployed processes; buttons to start `demoReview` instance, list tasks, complete first task — validating React→REST→Spring→Flowable chain. Only justified libraries (react, react-dom, vite, plugin-react, typescript) — no router/UI kit/state lib this stage.

S13 — Docs: `README.md`, `docs/architecture.md` (components' responsibilities, how to run everything, environment variables), `docs/decisions/` with ADRs (numbered `ADR-000N-short-name.md`): ADR-0001 architecture separation (REST/JSON boundary; React never touches PostgreSQL/Flowable), ADR-0002 version choices (Boot 4.0.9 + Flowable 8.0.0 + Java 21 + PostgreSQL 18), ADR-0003 Flowable BPMN-only and data decoupling, ADR-0004 security permitAll is temporary, ADR-0005 everything-runs-in-Docker (user decision; no local JDK), ADR-0006 business-data migration strategy deferred (Hibernate `ddl-auto: none`, future Flyway ADR pending).

S14 — Quality gate (user chain verbatim): "PostgreSQL ↓ Spring Boot ↓ Flowable ↓ REST API ↓ React" — all verified end-to-end by the parent with real HTTP calls: compose up db → backend healthy + Flowable engine initialized + process deployed → `GET /api/health` UP → `POST /api/workflows/demoReview` 201 → `GET /api/tasks` shows 1 → `POST /api/tasks/{id}/complete` 200 `processEnded:true` → frontend Vite page reachable at :5173 and its `/api` proxy reaches backend.

S15 — Git: repo already `git init -b main`; `.gitignore` (target/, node_modules/, dist/, .env, IDE files, docker volumes); NO push, NO remote.

S16 — Restrictions (user, binding): implement no full users, advanced auth, enterprise roles, contracts, PQRS, incidents, reports, dashboards, external integrations, AI, or anything beyond what validates the architecture.

## Tasks

T1 — Inline (parent): root scaffolding — `.gitignore`, `.env.example`, root `docker-compose.yml` (db + backend + frontend, healthchecks, env wiring), drive-access sanity check. Status: DONE (2026-10-28: three files written; Docker daemon was down at check time — starting Docker Desktop, untested until T5). Commit: feat(root) unit.
T2 — Delegated direct (writer reason: parallel unit #1 — backend, disjoint surface): full backend scaffold per S2–S6, S9–S11. Status: DONE with parent fixes (2026-10-28: worker wrote 31 files; parent fixed compile errors — `org.flowable.task.api.Task` import, Boot 4 test package rename `org.springframework.boot.webmvc.test.autoconfigure`; image builds green). Commit: feat(backend) unit.
T3 — Delegated direct (writer reason: parallel unit #2 — frontend, disjoint surface): Vite React TS app per S12, API service matching S4 contract. Status: DONE (2026-10-28: 18 files; `tsc -b && vite build` green inside container — TypeScript resolved to 5.9.3; page + `/api` proxy reachable in runtime). Commit: feat(frontend) unit.
T4 — Inline (parent): docs per S13 + AGENTS.md rewrite with verified commands. Status: DONE (2026-10-28: README.md, docs/architecture.md, ADR-0001..0007; AGENTS.md replaced with verified facts). Commit: docs unit.
T5 — Inline (parent): end-to-end verification per S14 + test strategy change. Status: DONE (2026-10-28). Evidence below in Log L5–L7.

## Log

L1 — 2026-10-28, user request (verbatim intent): "iniciar un nuevo proyecto de aplicación empresarial" — React+TS/Vite + Spring Boot + Flowable + PostgreSQL + REST/JSON + JPA/Hibernate + Git + Docker; stage 1 = "analizar, diseñar e inicializar correctamente la estructura técnica", "NO desarrollar todavía funcionalidades de negocio"; "El objetivo final … es entregar un proyecto base ejecutable, no una aplicación empresarial terminada."
L2 — 2026-10-28 environment check: ✅ Node v24.20.0, Docker CLI 29.8.2 (daemon initially DOWN — starting it), Compose v5.6.0, Git 2.51.2; ❌ only JRE 1.8, no JDK 17+, no Maven/Gradle, `npm.ps1` blocked by execution policy (use `npm.cmd` if ever needed). User decision via question: "Quiero ejecutar todo en contenedores de docker" → no local JDK; Docker-first dev (ADR-0005).
L3 — 2026-10-28 version research: Flowable OSS 8.0.0 (2026-02-27) is built on Spring Framework 7 / Spring Boot 4 and dropped Boot 3 support → chose Spring Boot 4.0.9 (Flowable-managed compatible minor) + Flowable 8.0.0. Spring Boot 3.5 OSS support already ended (2026-06).
L4 — 2026-10-28: `git init -b main` done. Directory was empty except the AGENTS.md placeholder created earlier this session.
L5 — 2026-10-28 failures found and fixed during backend compile (2): wrong import `org.flowable.engine.task.Task` → `org.flowable.task.api.Task` (WorkflowServiceImpl); Boot 4 moved `@AutoConfigureMockMvc` to package `org.springframework.boot.webmvc.test.autoconfigure` (both MockMvc tests fixed). Root cause of the second: Boot 4 modularized test starters (`spring-boot-starter-webmvc-test`, already in pom).
L6 — 2026-10-28 H2 strategy replaced: full-context tests failed with `Unknown data type: "IDENTITY"` while Flowable 8.0.0 created `ACT_HI_TSK_LOG` on Boot-managed H2 2.4.240 (incompatibility in flowable-task-service DDL). Decision: tests run in a dedicated `backend-test` compose service against REAL PostgreSQL (`interveloz_test`, created idempotently via `scripts/db-init-test.ps1` using `docker exec`); runtime image builds `-DskipTests`. ADR-0006. Suite result: exit 0 (3 tests green: full demo lifecycle, health shape, 404 shape).
L7 — 2026-10-28 network-drive Docker limitiation discovered and handled: bind mounts from `Z:` (SMB/UNC) arrive empty in containers (Docker Desktop does not share network paths) — this broke the frontend container (`/app/package.json` ENOENT) and the initdb provisioning. Fixes: frontend sources baked into its image (no hot reload from host; documented in ADR-0005), test db via `docker exec`. E2E runtime chain verified from host: `/api/health` UP → `GET /api/workflows` lists demoReview v1 → start instance (id returned) → 1 task "Review request" → complete → `processEnded: true` → empty task list; 404 shape verified for unknown processKey; frontend page HTTP 200 at :5173 and its `/api` proxy reaches the backend. S14 satisfied.
L8 — 2026-10-28 worker micro-decisions accepted: Boot 4 renames (`spring-boot-starter-webmvc` replacing deprecated `spring-boot-starter-web`; `spring-boot-starter-webmvc-test` for MockMvc), two response-envelope records beyond the initial DTO list (needed for `{"processes":[...]}`/`{"tasks":[...]}`), TypeScript `~5.9.0` resolving to 5.9.3 (5.9.0 never published), inline `declare const process` shim in vite.config.ts (no `@types/node`).
