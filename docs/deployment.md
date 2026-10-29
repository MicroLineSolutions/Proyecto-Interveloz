# Guía de Despliegue — Interveloz (Servidor de Pruebas)

## 1. Arquitectura de Despliegue

```text
Equipo de desarrollo
        |
        | git push
        v
GitHub (rama main)
        |
        | GitHub Actions (workflow: deploy-test.yml)
        v
Self-hosted GitHub Actions Runner (servidor local)
        |
        | docker compose --env-file /opt/interveloz/.env
        v
Servidor local de pruebas
        |
        +-- PostgreSQL (volumen persistente db-data)
        +-- Spring Boot (backend)
        +-- React (frontend)
```

**Principios clave:**
- **Sin SSH expuesto a Internet**: El runner se ejecuta en el servidor y se conecta *saliente* a GitHub (HTTPS 443).
- **Configuración persistente fuera del repo**: El archivo `.env` real reside en `/opt/interveloz/.env` y **nunca** se versiona.
- **Despliegue idempotente**: `docker compose up -d` actualiza contenedores sin tocar volúmenes de datos.
- **Validación obligatoria**: Las pruebas de integración (`backend-test`) deben pasar antes de actualizar los servicios.

---

## 2. Instalación Inicial del Servidor

### 2.1 Requisitos previos
- **SO**: Linux (Ubuntu 22.04/24.04, Debian 12, o compatible).
- **Docker Engine** ≥ 24.0 y **Docker Compose V2** (`docker compose`).
- **Git** y **curl**.
- Usuario no root con pertenencia al grupo `docker`:
  ```bash
  sudo usermod -aG docker $USER
  # Requiere nuevo login o: newgrp docker
  ```

### 2.2 Directorio de trabajo y configuración
```bash
sudo mkdir -p /opt/interveloz
sudo chown $USER:$USER /opt/interveloz
```
Crear el archivo de entorno **fuera del repositorio**:
```bash
cat > /opt/interveloz/.env <<'EOF'
# Base de datos
DB_NAME=interveloz
DB_USER=interveloz
DB_PASSWORD=cambiar_por_password_seguro
DB_PORT=5432

# Puertos expuestos en el host
BACKEND_PORT=8080
FRONTEND_PORT=5173
EOF
chmod 600 /opt/interveloz/.env
```

> **Importante**: Este archivo **no** se crea ni modifica automáticamente por el pipeline. El administrador del servidor es responsable de su contenido y permisos.

---

## 3. Configuración del Self-Hosted Runner

### 3.1 Obtener token de registro
En GitHub: `Settings > Actions > Runners > New self-hosted runner`.
Copiar el token generado (validez limitada).

### 3.2 Instalar el runner
```bash
cd /opt
mkdir -p actions-runner && cd actions-runner
# Descargar la versión más reciente para Linux x64 desde:
# https://github.com/actions/runner/releases
curl -o actions-runner-linux-x64-<version>.tar.gz -L <URL>
tar xzf actions-runner-linux-x64-<version>.tar.gz

# Configurar (ejecutar como el usuario que correrá el runner, NO root)
./config.sh --url https://github.com/<owner>/<repo> --token <TOKEN> \
  --labels self-hosted,linux,interveloz-test \
  --work _work \
  --unattended
```

### 3.3 Instalar como servicio systemd
```bash
sudo ./svc.sh install
sudo ./svc.sh start
# Ver estado: sudo ./svc.sh status
```

> El runner debe ejecutarse con un usuario que pertenezca al grupo `docker` y tenga lectura en `/opt/interveloz/.env`.

---

## 4. Variables Necesarias (Archivo `/opt/interveloz/.env`)

| Variable       | Descripción                              | Ejemplo            |
|----------------|------------------------------------------|--------------------|
| `DB_NAME`      | Nombre de la base de datos principal     | `interveloz`       |
| `DB_USER`      | Usuario de PostgreSQL                    | `interveloz`       |
| `DB_PASSWORD`  | Contraseña de PostgreSQL (segura)        | `********`         |
| `DB_PORT`      | Puerto interno de PostgreSQL (contenedor)| `5432`             |
| `BACKEND_PORT` | Puerto host para Spring Boot             | `8080`             |
| `FRONTEND_PORT`| Puerto host para React/Vite              | `5173`             |

El workflow lee **exclusivamente** este archivo mediante `--env-file /opt/interveloz/.env`.

---

## 5. Despliegue Automático

- **Disparador**: `push` a la rama `main`.
- **Flujo**:
  1. Checkout del código en el workspace del runner.
  2. Verificación de existencia de `/opt/interveloz/.env`.
  3. Ejecución de `backend-test` (suite de integración contra PostgreSQL real).
  4. `docker compose build` y `docker compose up -d --remove-orphans`.
  5. Health checks de backend (`/api/health` → HTTP 200 + `"status":"UP"`) y frontend (HTTP 200 en `/`).

Si **cualquier paso falla**, el workflow termina en rojo y no se considera desplegado.

---

## 6. Despliegue Manual

- En GitHub: `Actions > Deploy to Test Server > Run workflow`.
- Útil para re-desplegar el mismo commit sin nuevos cambios, o para probar la configuración del runner.

---

## 7. Diagnóstico de Fallos

| Síntoma | Comando de diagnóstico |
|---------|------------------------|
| Workflow falla en "Verify environment file" | `ls -la /opt/interveloz/.env` |
| Tests fallan | `docker compose --env-file /opt/interveloz/.env --profile test run --build --rm backend-test` |
| Backend no responde | `docker compose --env-file /opt/interveloz/.env logs --tail=200 backend` |
| Frontend no responde | `docker compose --env-file /opt/interveloz/.env logs --tail=200 frontend` |
| Base de datos no inicia | `docker compose --env-file /opt/interveloz/.env logs --tail=200 db` |
| Contenedores no recreados | `docker compose --env-file /opt/interveloz/.env ps -a` |

**Nota**: El runner ejecuta los comandos en su directorio de trabajo (ej. `/opt/actions-runner/_work/interveloz/interveloz`). Usar `docker compose` desde ahí con `--env-file /opt/interveloz/.env` apunta al compose.yml del checkout.

---

## 8. Rollback Básico

El workflow no implementa rollback automático. Para volver a la versión anterior:

```bash
# En el servidor, en el directorio del checkout del runner:
cd /opt/actions-runner/_work/interveloz/interveloz

# Opción A: Reset del código y re-despliegue manual
git fetch origin
git reset --hard origin/main~1
# Ejecutar manualmente los pasos de build/up (o re-lanzar workflow_dispatch)

# Opción B: Si hay tags de release
git checkout <tag-anterior>
# Re-lanzar workflow_dispatch
```

> **Regla de seguridad**: Nunca ejecutar `docker compose down -v`. El volumen `db-data` debe conservarse siempre.

---

## 9. Decisiones Arquitectónicas Relacionadas

- **ADR-0005**: Entorno de desarrollo dockerizado (sin bind mounts en red SMB).
- **ADR-0006**: Pruebas contra PostgreSQL real (no H2).
- **ADR-0008** (este documento): CI/CD con runner self-hosted y despliegue idempotente.