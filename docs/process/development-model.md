# Modelo de desarrollo — Interveloz

- Estado: **vigente y obligatorio** (2026-11-04)
- Alcance: todo el desarrollo del producto, desde la etapa 2 en adelante
- Vinculante para: agentes de código (ver `AGENTS.md`) y personas que trabajen en el repositorio

## 1. Principio

**Interveloz se desarrolla de forma iterativa, incremental y guiada por especificación.**

- **Iterativo**: el producto se construye en ciclos cortos y repetidos. Cada ciclo revisa y mejora lo anterior en lugar de dar por cerrada una fase antes de verla funcionar.
- **Incremental**: cada ciclo agrega una porción terminada y utilizable del producto. El sistema crece por suma de incrementos que funcionan, no por acumulación de piezas a medio terminar.
- **Guiado por especificación**: primero se documenta qué debe hacer el sistema; después se escribe el código que lo cumple. **La documentación es la fuente de verdad.**

Los tres se aplican juntos. Iterar sin incrementar es reescribir; incrementar sin especificar es improvisar; especificar sin iterar es cascada.

## 2. La documentación es la fuente de verdad

### 2.1 Jerarquía documental

| Nivel | Documento | Qué manda |
| --- | --- | --- |
| 1 | **Especificación del incremento** (`odd/tasks/<feature>.md`, `## Specs`) | Qué debe hacer el sistema, con criterios de aceptación verificables |
| 2 | **Decisiones arquitectónicas** (`docs/decisions/ADR-*.md`) | Cómo se resuelve estructuralmente, y por qué |
| 3 | **Arquitectura** (`docs/architecture.md`) | Estructura vigente del sistema |
| 4 | **Código y pruebas** | Implementación de los niveles 1–3 |

El código **no** es fuente de verdad: es la consecuencia verificable de la especificación. Cuando código y especificación discrepan, el defecto está en el código, salvo que se demuestre lo contrario por el procedimiento de §2.6.

### 2.2 Regla de especificación primero

1. Ningún cambio de comportamiento se implementa sin una regla escrita que lo defina.
2. La especificación se escribe **antes** de la primera línea de código de ese incremento.
3. Se escribe por **incremento**, no por proyecto: una rebanada acotada que se implementa y verifica en el mismo ciclo.
4. Las reglas se numeran (`S1`, `S2`, …) y se citan por número. Un `S#` nunca se renombra; si cambia el sentido, se reescribe su texto y se deja constancia en el registro.

### 2.3 Criterio de aceptación ejecutable

Una regla sin verificación ejecutable no es especificación: es un deseo. Cada `S#` debe declarar:

```text
S# — <regla en una frase>
Dado:    <estado o insumo inicial>
Cuando:  <acción sobre el sistema>
Entonces: <efecto observable exacto: código, cuerpo, mensaje, estado persistido>
Verificación: <comando o paso concreto que lo demuestra>
```

Si no se puede escribir el campo `Verificación`, la regla no está lista para implementarse. Se completa o se descarta; no se implementa a ciegas.

### 2.4 Revisión de la especificación (gate previo al código)

**Antes de la primera línea de código**, la especificación pasa por una revisión explícita. Si la especificación está bien definida, la implementación no debería encontrar sorpresas; si aparecen, es señal de que el gate no se hizo bien.

Checklist obligatorio, respondido por escrito:

| # | Pregunta | Si la respuesta es NO |
| --- | --- | --- |
| 1 | ¿Cada `S#` tiene `Dado / Cuando / Entonces / Verificación` completos? | La spec no está lista |
| 2 | ¿Las reglas usan las palabras textuales del usuario para entradas, salidas, códigos y mensajes? | Reescribir citando el pedido |
| 3 | ¿El alcance cabe en un incremento verificable? | Recortar antes de codificar |
| 4 | ¿Están declarados los casos de error y borde, no solo el caso feliz? | Agregarlos |
| 5 | ¿Contradice algún ADR, el esquema vigente o el contrato de API actual? | Resolver el conflicto primero (ADR o cambio de spec) |
| 6 | ¿Está identificado el corte vertical completo (datos → backend → API → frontend)? | Completar el diseño del corte |
| 7 | ¿Queda alguna decisión de producto abierta? | Preguntar al usuario y detenerse |
| 8 | ¿La especificación está en la misma rama que el código que va a implementarla? | Moverla antes de empezar |

**Veredicto:** `APTA` o `NO APTA` con el motivo. Se registra en el `## Log` del incremento: `spec revisada 2026-11-04 · APTA · 6 S#, 2 casos de borde`.

**Quién revisa:** el orquestador contra los ADRs, el estado del sistema y las palabras del usuario. Para incrementos que tocan alto riesgo (§ de riesgo), la revisión es **independiente** (verificador read-only o el usuario). Las reglas de negocio las aprueba el usuario: la revisión mecánica valida la forma, no reemplaza su decisión.

Una spec `NO APTA` no se implementa. No hay excepciones por urgencia: si urge, se recorta el alcance hasta que pase el gate.

### 2.5 Co-locación: la especificación vive en la rama del código

Queda prohibido mantener especificaciones en ramas, commits huérfanos, documentos externos o cualquier ubicación que no sea ancestro del código que las implementa.

- La especificación y el código que la cumple viajan **en la misma rama**.
- Al cerrar un incremento, la especificación está en el historial del código, no en un lugar paralelo.
- Una especificación que no está en la rama del trabajo **no existe** para efectos de verificación.

> Este punto es explícito por una razón concreta: en el intento anterior la especificación del MVP quedó en un commit que no era ancestro de la rama del código, y el código se implementó sin poder contrastarse contra ella.

### 2.6 Cuando el código no funciona: triaje antes de tocar nada

Un fallo de verificación **no autoriza** a modificar código hasta poner verde. Primero se clasifica la causa, y esa clasificación queda registrada.

| Causa | Diagnóstico | Acción |
| --- | --- | --- |
| **A — La especificación estaba mal o incompleta** | El comportamiento observado es razonable, pero el `S#` pedía otra cosa, o no preveía el caso | **Volver a diseño**: se corrige el `S#` (con la razón del cambio en el registro), después se ajusta el código |
| **B — El código no cumple la especificación** | El `S#` es correcto y la implementación se desvió | Se corrige **solo el código**; la especificación no se toca |
| **C — La prueba no verifica lo que el `S#` pide** | La prueba mide otra cosa, o mide menos | Se corrige **solo la prueba**; `S#` y código no se tocan |

**Prohibiciones duras:**

1. No se modifica la especificación y el código en el mismo paso para dejar una prueba en verde.
2. No se "ajusta" el comportamiento para que coincida con lo que ya se implementó. Si el código se desvió, se corrige el código.
3. No se relaja ni se deshabilita una prueba porque estorba. Deshabilitar una verificación exige cambio de `S#` (causa A) y registro explícito.
4. No se acepta "funciona de otra manera" como cierre. Si difiere de la especificación, es causa A o B; nunca un acuerdo tácito.

El registro de la causa va en el `## Log` del incremento, en una línea: `falló S7 · causa B · se corrigió la validación de entrada`.

### 2.7 Qué NO exige volver a diseño

Volver a la etapa de diseño es obligatorio cuando cambia el **contrato observable**. No es obligatorio —y sería paralizante— para:

- Refactors internos sin cambio de contrato (extraer una función, renombrar algo privado, reordenar clases).
- Formato, estilo y comentarios.
- Optimizaciones que no alteran entradas, salidas ni efectos observables.

**Sí exige volver a diseño**, siempre: contrato de API, modelo de datos, reglas de negocio, mensajes de error visibles al usuario, permisos y autorización, flujos de proceso, configuración publicada.

## 3. Reglas operativas

1. **Especificación primero, con gate.** Ningún cambio de comportamiento se implementa sin su regla escrita y su criterio de aceptación ejecutable (§2.2, §2.3), y sin pasar la revisión de especificación (§2.4) con veredicto `APTA`.
2. **Corte vertical obligatorio.** Cada iteración entrega una rebanada que atraviesa toda la cadena: base de datos → backend → API → frontend. No se entregan capas aisladas ("el backend ya está", "falta el frontend").
3. **Nada se declara terminado sin evidencia ejecutable.** El cierre incluye la demostración del flujo completo funcionando (petición real, respuesta real, estado persistido real). Un documento o una suite verde no reemplazan esa demostración.
4. **Incremento pequeño.** Una funcionalidad o un cambio de comportamiento acotado. Si no entra, se recorta el alcance; no se extiende la iteración.
5. **Se arranca desde verde.** No se comienza un incremento con build, suite o entorno roto. Primero se restaura.
6. **La documentación viaja con el incremento.** Lo que la iteración cambia se documenta en la misma iteración, y la especificación va en la misma rama que el código que la cumple (§2.5).
7. **Sin cascada disfrazada.** Prohibido planificar etapas cuyo único entregable sean documentos sin software. La especificación se escribe primero, pero **por incremento y junto al código**: nunca como una fase separada que se aleja del software que la verifica.
8. **Alcance honesto.** Lo que no se puede demostrar funcionando se reduce hasta que pueda. No se avanza acumulando deuda oculta ni se marca como completo lo que no se verificó.
9. **Cierre con registro.** Cada iteración termina con constancia en `odd/tasks/`: qué quedó funcionando, qué no, evidencia de verificación, causas de los fallos (A/B/C) y qué sigue.

## 4. Ciclo de una iteración

```text
1. Especificar    escribir los S# del incremento con criterios de aceptación ejecutables
2. Revisar spec   gate §2.4 → veredicto APTA o NO APTA   ← BLOQUEANTE
3. Diseñar        decidir el corte vertical y, si aplica, el ADR
4. Implementar    el corte vertical más pequeño que cumpla los S#
5. Verificar      de punta a punta con evidencia ejecutable
6. Si falla       clasificar causa A/B/C y volver al paso 1 o al paso 4
7. Registrar      cierre del incremento y decisión del siguiente
```

- El paso 2 es obligatorio y bloqueante: sin `S#` con verificación escrita y veredicto `APTA`, no se pasa al paso 4.
- El paso 6 nunca es "cambiar código hasta que pase". Es clasificar y actuar sobre la causa correcta.
- No se avanza al paso 7 con una verificación roja.

## 5. Relación con el registro de trabajo

`odd/tasks/` es el registro histórico de iteraciones y contiene la especificación vigente de cada incremento. Un archivo por incremento relevante, con sus `S#`, sus criterios de verificación, su evidencia y el registro de causas de fallo. Los incrementos menores pueden registrarse en el archivo del incremento en curso.

## 6. Referencias

- [`workflow.md`](workflow.md) — mapa operativo del arnés: agentes, subagentes, skills, verificación y gates
- `AGENTS.md` — reglas vinculantes para agentes de código
- `README.md` — definición del proyecto
- `docs/architecture.md` — arquitectura vigente
- `docs/decisions/` — decisiones arquitectónicas (ADRs)
