# ADR-0006: Tests del backend contra PostgreSQL real (H2 descartado)

- Estado: Adoptado (2026-10-28)

## Contexto

La suite del backend carga el contexto completo de Spring Boot (Flowable incluido) y necesita base de datos. El enfoque convencional (H2 en memoria) falló empíricamente:

```text
org.flowable.common.engine.api.FlowableException: couldn't create db schema:
create table ACT_HI_TSK_LOG ...
Caused by: org.h2.jdbc.JdbcSQLNonTransientException: Unknown data type: "IDENTITY"
```

El DDL del módulo `flowable-task-service` (8.0.0) usa el tipo `IDENTITY`, inválido en la versión de H2 que Boot 4 gestiona (2.4.240). H2 ya no era el motor objetivo: es solo un doble falsificado del Postgres real.

## Decisión

1. La imagen de runtime se construye con `mvn -DskipTests package` (la etapa de build de Docker no puede alcanzar un contenedor de base de datos).
2. Existe un servicio dedicado `backend-test` (perfil `test` de Compose, imagen `Dockerfile.test`) que ejecuta `mvn test` en la red de Compose contra la base real `interveloz_test` (PostgreSQL, misma imagen que producción).
3. El perfil `test` se conecta con variables de entorno (`DB_HOST=db`, `DB_NAME=interveloz_test`), consistente con la filosofía de configuración S5.
4. La base de pruebas se crea de forma idempotente con `scripts/db-init-test.ps1` (requiere `-ExecutionPolicy Bypass` en este host, ver kicker de política de ejecución de PowerShell).

## Consecuencias

- Los tests corren sobre el MISMO motor SQL que producirán: sin sorpresas de dialecto.
- Coste: la suite requiere el servicio `db` sano (compose gestiona el orden); es más lenta que H2 pero determinista.
- Pendiente para el futuro: elegir herramienta de migraciones para el esquema de NEGOCIO (Flyway es el candidato natural); Flowable continuará gestionando su propio esquema `ACT_*`.
