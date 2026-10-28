# ADR-0001: Separación frontend / backend / base de datos vía REST/JSON

- Estado: Adoptado (2026-10-28)
- Alcance: base técnica

## Contexto

Interveloz es una plataforma empresarial con frontend React y backend Java/Spring. Se separan las responsabilidades desde el primer día.

## Decisión

- Bordes de tres capas: React (contenedores Vite), Spring Boot (API), PostgreSQL (datos).
- Único protocolo frontend↔backend: HTTP REST + JSON sobre `/api/**`.
- React no toca PostgreSQL ni el motor Flowable: ningún driver cliente en el bundle y ninguna conexión directa desde el navegador.
- Flowable queda embebido en el backend: es infraestructura interna de Spring Boot, invisible para el frontend.

## Consecuencias

- El contrato de la API se define tipado en el backend (DTO records) y se refleja en TypeScript en `frontend/src/types/api.ts`.
- El proxy de Vite (`/api`) mantiene un único punto de entrada en desarrollo; el origen/URL público de producción se decidirá cuando exista despliegue.
- Cualquier futuro servicio externo o app móvil consume la misma API REST sin duplicar lógica.
