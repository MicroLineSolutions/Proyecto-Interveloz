# ADR-0002: Elección de versiones del stack

- Estado: Adoptado (2026-10-28)

## Contexto

Proyecto nuevo en octubre de 2026; hay que fijar versiones LTS y compatibles entre Spring Boot, Flowable y Java.

## Decisión

| Componente | Versión | Por qué |
| --- | --- | --- |
| Spring Boot | 4.0.9 | Flowable OSS 8.0.0 está construido sobre Spring Framework 7 / Boot 4 y **eliminó el soporte de Boot 3**; la línea 4.0.x es la que Flowable recomienda. Boot 4.1 existe (4.1.2) pero Flowable 8.0.0 se publicó contra 4.0.x (ver ADR de upgrade futuro). |
| Flowable | 8.0.0, solo `flowable-spring-boot-starter-process` | Último OSS estable; motor BPMN embebido. CMMN/DMN NO se incluyen hasta necesidad concreta (decisión del usuario). |
| Java | 21 LTS | Baseline de Boot 4 / Flowable 8; LTS maduro para el toolchain Docker `eclipse-temurin:21`. |
| PostgreSQL | 18 (imagen `postgres:18-alpine`) | Actual estable; credentials y configuración 100% por environment. |
| React / TS / Vite | 19.2 / 5.9.3 / 7.x | Versiones actuales; se evita añadir librerías sin necesidad (ver ADR-0007). |

## Alternativas descartadas

- Boot 3.5.x: soporte OSS terminado (junio de 2026) e incompatible con Flowable 8.
- Boot 4.1.2: pairing no verificado por Flowable 8.0.0; migración posterior cuando Flowable alinee (Service Pack 8.x).
- JDK 17: válido pero 21 LTS da virtual threads y mayor vida útil.

## Consecuencias

- Compatibilidad verificada EMPRÍRICAMENTE en esta etapa: imagen backend construida, suite verde contra Postgres real, y cadena completa operativa.
- Al aparecer Flowable 8.1.x/Service Pack alineado con Boot 4.1, evaluar bump (parche controlado de pares pom.xml).
