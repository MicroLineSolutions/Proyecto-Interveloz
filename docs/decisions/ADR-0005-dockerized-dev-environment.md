# ADR-0005: Desarrollo 100% en contenedores (sin JDK local)

- Estado: Adoptado (2026-10-28)

## Contexto

La máquina del proyecto no tiene JDK moderno (solo JRE 1.8), ni Maven/Gradle, y el usuario decidió explicitamente: "Quiero ejecutar todo en contenedores de Docker". Además, el repositorio vive en una unidad de red (`Z:` → SMB/UNC).

## Decisión

1. Todo el ciclo de backend (compilar, probar, ejecutar) ocurre dentro de imágenes Docker; el build usa `maven:3.9-eclipse-temurin-21` y el runtime `eclipse-temurin:21-jre-alpine`. No se requiere JDK/Maven en el host.
2. Frontend: dev-server de Vite en contenedor `node:22-alpine`; validación de tipos con `tsc -b` dentro del contenedor.
3. Limitación documentada: Docker Desktop **no puede bind-montar rutas de red (SMB/UNC)**. Los mounts `./frontend:/app` y `./docker/initdb:...` llegaban vacíos. Consecuencias adoptadas:
   - Sin hot-reload del frontend desde el host: los contenedores trasnportan las fuentes dentro de la imagen; tras un cambio: `docker compose build frontend`.
   - La base `interveloz_test` se crea por `docker exec` (`scripts/db-init-test.ps1`), no por `/docker-entrypoint-initdb.d` (el que funciona igual cuando el repo esté en disco local).
4. `docker-compose.yml` documenta esto inline donde aplica.

## Consecuencias

- Entorno reproducible y homogéneo para cualquier máquina: único requisito Docker.
- Iteración de backend un poco más lenta que con JDK local (sin IDE run); se mitiga con las capas de caché de Maven y Docker.
- Si el equipo se mienta a disco local más adelante, se puede Reactivar el bind mount del frontend y recupera hot-reload sin cambios de código.
