# ADR-0003: Flowable como motor BPMN puro y datos de negocio desacoplados

- Estado: Adoptado (2026-10-28)

## Contexto

Requisito del usuario: Flowable se usa como motor de workflows BPMN, desacoplado de la lógica de negocio "tanto como razonablemente posible"; los datos de negocio deben permanecer en nuestras entidades y tablas. "No utilizar Flowable como sustituto de la base de datos de negocio".

## Decisión

1. Se integra únicamente `flowable-spring-boot-starter-process` (motor de procesos BPMN). Sin CMMN, DMN u otros módulos hasta que exista necesidad concreta.
2. Flowable administra sus propias tablas `ACT_*` (`flowable.database-schema-update: true` en esta etapa). El esquema de negocio se administrará aparte (ver ADR-0006).
3. Los procesos BPMN viven en `backend/src/main/resources/processes/` y se auto-despliegan al arrancar (DefaultAutoDeploymentStrategy de Flowable).
4. Punto único de acoplamiento: el paquete `com.interveloz.workflow` concentra constantes y, en el futuro, todo el código cara a BPMN (delegates, listeners). Los servicios de negocio acceden a Flowable solo a través de la capa `service` (hoy, `WorkflowServiceImpl`); los controllers jamás tocan Flowable.
5. Los paquetes `entity`/`repository` están vacíos a propósito: cuando existan entidades de negocio se usarán JPA + Spring Data, nunca entidades de Flowable.

## Consecuencias

- El proceso demo (`demoReview`) solo maneja variables técnicas, sin datos de negocio.
- Si el acoplamiento crece, la ruta preparada es transformar `workflow/` en un layer anti-corrupción formal entre servicio de negocio y motor.
