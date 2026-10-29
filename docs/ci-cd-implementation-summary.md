# Resumen de Implementación CI/CD — Interveloz (Etapa 1)

**Estado**: ✅ **Operativo y verificado en servidor de pruebas**
**Fecha**: 29 de octubre de 2026
**Commit base**: `7fb9b55` (HEAD de `main`)

---

## 1. Arquitectura Desplegada

```
Desarrollo local → git push → GitHub (main) → GitHub Actions
                                                          ↓
                                              Self-hosted Runner (servidor local)
                                                          ↓
                                              docker compose --env-file /opt/interveloz/.env
                                                          ↓
                                              Servicios: PostgreSQL + Spring Boot + React
```

- **Sin SSH entrante**: El runner inicia conexión saliente HTTPS 443 a GitHub.
- **Configuración fuera del repo**: `/opt/interveloz/.env` en el servidor (nunca versionado).
- **Despliegue idempotente**: `docker compose up -d --remove-orphans` preserva volumen `db-data`.

---

## 2. Archivos Creados en el Repositorio

| Archivo | Propósito |
|---------|-----------|
| `.github/workflows/deploy-test.yml` | Pipeline: tests → build → deploy → health checks |
| `docs/deployment.md` | Guía operativa completa (instalación, diagnóstico, rollback) |
| `docs/decisions/ADR-0008-ci-cd-self-hosted-deployment.md` | Decisión arquitectónica con alternativas y consecuencias |

---

## 3. Archivos Modificados

| Archivo | Cambio Clave |
|---------|--------------|
| `AGENTS.md` | **5 reglas obligatorias** para agentes IA (commit ≠ deploy, push = auto-deploy, no push sin autorización, no deploy manual sin autorización, secretos en `/opt/interveloz/.env`) |
| `docker-compose.yml` | Healthcheck Docker en `backend` usando `wget /api/health` |
| `.gitignore` | Ignorar `.atl/` (caché local del agente) |

---

## 4. Flujo del Workflow (`.github/workflows/deploy-test.yml`)

**Triggers**: `push` a `main` + `workflow_dispatch` (manual)
**Concurrencia**: `deploy-test-server` (`cancel-in-progress: false`)
**Runner**: `runs-on: [self-hosted, linux, interveloz-test]`

**Pasos**:
1. **Checkout** del código en workspace efímero del runner
2. **Verificar** existencia de `/opt/interveloz/.env`
3. **Tests de integración**: `docker compose --env-file "$ENV_FILE" --profile test run --build --rm backend-test`
4. **Build + Deploy**: `docker compose --env-file "$ENV_FILE" build && up -d --remove-orphans`
5. **Health checks post-deploy**:
   - Backend: HTTP 200 en `/api/health` + JSON `"status":"UP"` (reintentos 12×5s)
   - Frontend: HTTP 200 en `/`

**Reglas de seguridad en workflow**:
- ❌ Sin `docker image prune`
- ❌ Sin `docker compose down -v`
- ❌ Sin creación/modificación automática de `.env`
- ✅ Parseo seguro de puertos desde `/opt/interveloz/.env` (no depende de `export`)

---

## 5. Requisitos del Servidor (Verificados)

| Componente | Versión/Config |
|------------|----------------|
| SO | Linux (Ubuntu/Debian) |
| Docker Engine | ≥ 24.0 |
| Docker Compose | V2 (`docker compose`) |
| Usuario runner | Pertenece a grupo `docker` |
| Archivo `.env` | `/opt/interveloz/.env` (chmod 600) |
| Runner labels | `self-hosted, linux, interveloz-test` |
| Runner servicio | systemd (`svc.sh install/start`) |

---

## 6. Variables en `/opt/interveloz/.env` (Servidor)

```bash
DB_NAME=interveloz
DB_USER=interveloz
DB_PASSWORD=<seguro>
DB_PORT=5432
BACKEND_PORT=8080
FRONTEND_PORT=5173
```

---

## 7. Reglas de Operación para Agentes IA (AGENTS.md)

1. **Commit local ≠ deployment** — Solo push a `main` dispara deploy.
2. **Push a `main` = auto-deploy** — Workflow se ejecuta automáticamente.
3. **Ningún agente hace push sin autorización explícita** — Usuario debe decir "haz push" o equivalente.
4. **Ningún agente ejecuta deployment manual** — Ni `workflow_dispatch` vía API, ni `docker compose` en servidor.
5. **Secretos fuera de Git** — `.env` real en `/opt/interveloz/.env`; `.gitignore` excluye `.env`.

---

## 8. Comandos de Diagnóstico (Referencia Rápida)

| Problema | Comando |
|----------|---------|
| Ver logs backend | `docker compose --env-file /opt/interveloz/.env logs -f backend` |
| Ver logs frontend | `docker compose --env-file /opt/interveloz/.env logs -f frontend` |
| Ver logs DB | `docker compose --env-file /opt/interveloz/.env logs -f db` |
| Estado contenedores | `docker compose --env-file /opt/interveloz/.env ps` |
| Health backend manual | `curl http://localhost:8080/api/health` |
| Re-desplegar manual | GitHub Actions → Deploy to Test Server → Run workflow |

---

## 9. Rollback Básico (Documentado en deployment.md)

```bash
cd /opt/actions-runner/_work/interveloz/interveloz
git fetch origin
git reset --hard origin/main~1
# Re-lanzar workflow_dispatch o push forzado (requiere autorización)
```
> **Regla**: Nunca `docker compose down -v`. Volumen `db-data` intocable.

---

## 10. Próximos Pasos Sugeridos (Fuera de Etapa 1)

- [ ] Notificaciones (Slack, email, webhook) en éxito/fallo del workflow
- [ ] Automatizar actualización periódica del self-hosted runner
- [ ] Estrategia de limpieza de imágenes Docker (mantenimiento programado)
- [ ] Evaluar GitOps (ArgoCD/Flux) para multi-entorno / Kubernetes
- [ ] Tags de release + changelog automatizado

---

## 11. Historial de Commits Relevantes

```
7fb9b55 chore: ignore .atl/ local agent cache directory
8f1e5c9 docs: add deployment rules to AGENTS.md and backend healthcheck
8b32396 ci: add GitHub Actions workflow for self-hosted deployment to test server
b69cc3b chore(odd): record stage-1 unit commits and verification evidence
f62263f docs: README, architecture, ADR-0001..0007, AGENTS.md with verified commands
```

---

**Validación final**: Pipeline ejecutado exitosamente en servidor de pruebas tras push a `main`. Health checks de backend y frontend pasaron. Despliegue idempotente confirmado.