# AGENTS.md — Interveloz

Instructions for AI coding agents (OpenCode and similar) working in this repository. Non-obvious context only — general advice lives nowhere here.

## Status

Enterprise platform base (stage 1, no business features yet): Spring Boot 4 backend + Flowable 8 BPMN + PostgreSQL 18 + React 19/Vite frontend, all built and run in Docker Compose. See `README.md`, `docs/architecture.md` and `docs/decisions/` for the full picture; odd work-stage log in `odd/tasks/`.

## Environment quirks (verified, this host)

- The repo lives on a **network drive (`Z:` = SMB/UNC)**. Docker Desktop **cannot bind-mount network paths** — mounts from this repo arrive EMPTY inside containers. Therefore: no host-source bind mounts (no frontend hot-reload; rebuild with `docker compose build frontend`), and DB initialization scripts in `/docker-entrypoint-initdb.d` are unreliable here (`scripts/db-init-test.ps1` uses `docker exec` instead). If the repo moves to a local disk, bind mounts become available again.
- No local JDK, no Maven: never call `java`, `mvn`, `javac` locally; everything compiles inside Docker (`maven:3.9-eclipse-temurin-21` build stage).
- PowerShell execution policy blocks unsigned scripts: `npm*.ps1` and repo scripts need `powershell -ExecutionPolicy Bypass -File ...` or `npm.cmd` instead of `npm`.
- Git needs a `safe.directory` exception for this share (UNC-path owner mismatch; configured once in the global config).

## Verified developer commands

```powershell
docker compose up -d                          # db + backend + frontend
docker compose build backend                  # rebuild backend (Maven/Docker layer cache makes re-builds fast)
docker compose build frontend                 # rebuild frontend after source changes
docker compose logs -f backend                # follow logs
powershell -ExecutionPolicy Bypass -File scripts/db-init-test.ps1   # idempotent, creates interveloz_test
docker compose --profile test run --build --rm backend-test         # full backend suite vs real PostgreSQL (exit 0 = green)
docker compose down -v                        # stop AND wipe the db-data volume (destructive)
```

- Backend tests run in the dedicated `backend-test` compose service against real PostgreSQL, NOT H2 — Flowable 8's schema scripts are incompatible with Boot 4's managed H2 (`IDENTITY` type; see ADR-0006). Do not reintroduce H2 for full-context tests.
- Runtime image build runs with `-DskipTests` on purpose (the Docker build stage cannot reach the db container). Tests live in `backend-test`.
- `docker compose run` does NOT rebuild a changed image unless `--build` is passed — stale-image failures look like config weirdness.
- Frontend build check: `docker run --rm --network none interveloz-frontend npm run build` (tsc strict + vite).

## Version pairing (constrained)

Flowable OSS 8.0.0 requires Spring Boot 4 / Framework 7 (Boot 3 support dropped) and was built against 4.0.x — keep `spring-boot-starter-parent 4.0.x` until a Flowable service pack explicitly supports 4.1. Java 21. Versions documented in ADR-0002; do not bump silently.

## Conventions that differ from defaults

- API surface is small and typed: all in/out through DTO records; error shape is fixed `{"timestamp","status","error","message","path"}` via the single `@RestControllerAdvice`. Do not bypass `services` in controllers (no repository access, no Flowable access).
- Business data must never live in Flowable tables: entities go to `entity/` + Spring Data repositories; Flowable owns only its `ACT_*` schema; process keys/constants live in `workflow/`.
- Spring Security is deliberately `permitAll` stateless in this stage (ADR-0004) — flag any deployment-facing work as requiring real auth first.
- Demo BPMN process `demoReview` is the technical proof of the whole chain; keep `src/main/resources/processes/` as the home of process definitions.
- DB config is env-only (`DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD`); never hardcode secrets.
