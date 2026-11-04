# Flujo de desarrollo con agentes — Interveloz

- Estado: **vigente y de lectura obligatoria** (verificado 2026-11-04)
- Complementa a [`development-model.md`](development-model.md) (modelo iterativo e incremental)
- Vinculante para agentes de código (ver [`AGENTS.md`](../../AGENTS.md)) y para quien opere el repositorio

Este documento describe **el arnés real**, no uno ideal. Se verificó contra la configuración instalada: `gentle-ai 4.3.1` sobre OpenCode, 12 subagentes, 3 servidores MCP y 5 plugins. Si la configuración cambia, este documento se actualiza o se marca obsoleto (§12).

---

## 1. Capas del sistema

| Capa | Qué es | Dónde vive |
| --- | --- | --- |
| **Runtime** | OpenCode: ejecuta agentes, aplica permisos, expone tools y MCP | `~/.config/opencode/` |
| **Arnés** | Gentle AI: protocolo ODD, agentes, motor de review, plugins | `opencode.jsonc`, `~/.agents/skills/`, `~/.gentle-ai/` |
| **Persona** | Voz y reglas de respuesta del orquestador | Prompt del agente primario |
| **Proyecto** | Reglas vinculantes del repositorio | `AGENTS.md`, `docs/process/`, `docs/decisions/` |
| **Memoria** | Engram: decisiones y descubrimientos persistentes | MCP `engram` |

El arnés no impone un workflow separado: **lo ejecuta el orquestador**. No hay un comando que "corra el proceso"; el orquestador *es* el proceso.

---

## 2. Agentes

### 2.1 Primarios (interactúan con el usuario)

| Agente | Rol | Qué decide |
| --- | --- | --- |
| **`gentle-orchestrator`** | Orquestador | Autoriza alcance, elige inline vs delegado, escribe código, publica veredictos, se detiene en los gates |
| **`gentleman`** | Persona de arquitecto senior | Solo voz, criterio y estilo; no ejecuta trabajo |

### 2.2 Subagentes de trabajo (ODD genérico)

| Agente | Permisos | Para qué |
| --- | --- | --- |
| **`gentle-ai-explore`** | Read-only (`edit`/`write`/`bash`/`task`: deny) | Mapear código cuando no alcanza el presupuesto de lectura del orquestador. Devuelve handoff comprimido con `path:line` |
| **`gentle-ai-worker`** | Edita, corre tests focalizados, **no commitea, no delega** | Escribir una unidad acotada dentro de una superficie de edición declarada |
| **`gentle-ai-verify`** | Read-only, solo comandos autorizados | Verificar contra el pedido (no contra el trabajo del escritor). Deriva sus propias probes y emite veredicto por `S#` |
| **`explorer`** | Read-only | Exploración rápida con modelo propio |

### 2.3 Subagentes del motor de review (RDD)

| Agente | Lente |
| --- | --- |
| **`review-risk`** | R1 — seguridad, privilegios, exposición de datos, dependencias |
| **`review-resilience`** | R4 — fallbacks, reintentos, degradación, observabilidad, carga |
| **`review-readability`** | R2 — nombres, complejidad, intención, mantenibilidad |
| **`review-reliability`** | R3 — tests como evidencia, cobertura, contratos, regresiones |
| **`review-refuter`** | Refutar hallazgos severos antes de aceptarlos |
| **`review-validator`** | Validar que una corrección resolvió el hallazgo |

Estos seis están atados al transporte nativo del motor (`opencode-review-transport`). **No son invocables manualmente**: fuera de una captura RDD rechazan la ejecución con `opencode_review_transport_relay_refused (reason: binding_mismatch)`. Un review pedido fuera del motor se hace por vía manual con revisores read-only genéricos, y así debe declararse en el informe.

### 2.4 Judgment Day

| Agente | Rol |
| --- | --- |
| **`jd-judge-a`** / **`jd-judge-b`** | Dos revisores ciegos e independientes, read-only |
| **`jd-fix-agent`** | Corrección quirúrgica de hallazgos confirmados, con tests focalizados |

---

## 3. Ciclo de una petición

```text
Petición
  ↓
1. Autorizar      ¿cambio autorizado o solo información?
  ↓
2. Explorar       leer el código existente antes de proponer nada
  ↓
3. Incertidumbre  ¿decisión de producto abierta? → 1 pregunta y detenerse
  ↓
4. Clasificar     chico (inline) vs grande (con registro)
  ↓
5. Especificar    S# con criterio de aceptación ejecutable
  ↓
6. Revisar spec   gate §2.4 → APTA / NO APTA          ← BLOQUEANTE
  ↓
7. Diseñar        decidir el corte vertical y ADR
  ↓
8. Implementar    inline o worker delegado, tarea por tarea
  ↓
9. Verificar      test enfocado + suite (+ verificador si hay alto riesgo)
  ↓
10. Si falla       triaje A/B/C → volver a 5 (causa A) o a 8 (causas B y C)
  ↓
11. Revisar       assess → STATUS → consentimiento → lentes → acknowledge
  ↓
12. Cerrar        Risk line, evidencia, qué falló, próximo paso
  ↓
13. Entregar      push / PR / merge = decisión del usuario
```

- El paso 6 es obligatorio y bloqueante: sin `S#` con verificación escrita y veredicto `APTA`, no se pasa al paso 8.
- El paso 10 nunca es "cambiar código hasta que pase". Es clasificar y actuar sobre la causa correcta.
- No se avanza al paso 12 con una verificación roja.

### 3.1 Autorización

Investigación, explicación, comparación, auditoría o propuesta son **read-only**: no se escribe, no se delega escritura, no se crean artefactos de implementación. Si la intención de cambio es ambigua, se pregunta una vez y se permanece read-only.

### 3.2 Clasificación de tamaño

Un trabajo es **chico** si se cumplen las tres:

1. **Entendido**: el resultado está especificado y no hay decisión de producto abierta.
2. **Riesgo contenido**: no toca ningún ítem de alto riesgo (§4.1).
3. **Retomable desde el diff**: con el pedido original y `git diff` alcanza para terminarlo.

**Grande** solo cuando falla (3). La cantidad de archivos, líneas, tests o tareas **nunca** decide el tamaño.

### 3.3 Especificación (bloqueante)

**Ningún cambio de comportamiento empieza por el código.** Antes de escribir la primera línea se registra la regla:

- Trabajo grande: `odd/tasks/<feature>.md` con `## Specs` (los `S#` citando las palabras textuales del usuario), `## Tasks` y `## Log`.
- Trabajo chico: la regla se declara en la respuesta del orquestador antes de editar, con el mismo formato `S#` y su verificación.

Formato mínimo de un `S#`:

```text
S# — <regla en una frase>
Dado:        <estado o insumo inicial>
Cuando:      <acción sobre el sistema>
Entonces:    <efecto observable exacto>
Verificación: <comando o paso concreto que lo demuestra>
```

Sin `Verificación` escrita, la regla no está lista y no se implementa. La especificación vive en la **misma rama** que el código: una especificación que no es ancestro del código no existe para efectos de verificación.

### 3.3-bis Revisión de la especificación (gate previo al código)

**Antes de la primera línea de código**, la especificación pasa por una revisión explícita (ver `development-model.md` §2.4). Checklist obligatorio:

| # | Pregunta | Si NO |
| --- | --- | --- |
| 1 | ¿Cada `S#` tiene `Dado / Cuando / Entonces / Verificación` completos? | Spec no lista |
| 2 | ¿Reglas citan palabras textuales del usuario? | Reescribir citando el pedido |
| 3 | ¿Alcance cabe en incremento verificable? | Recortar antes de codificar |
| 4 | ¿Casos de error y borde declarados? | Agregarlos |
| 5 | ¿Contradicta ADR, esquema o API vigente? | Resolver conflicto primero |
| 6 | ¿Corte vertical completo identificado? | Completar el diseño del corte |
| 7 | ¿Decisión de producto abierta? | Preguntar al usuario y detenerse |
| 8 | ¿Spec en la misma rama que el código? | Moverla antes de empezar |

Veredicto: `APTA` o `NO APTA` con motivo. Se registra en `## Log`: `spec revisada 2026-11-04 · APTA · 6 S#, 2 casos de borde`.

Una spec `NO APTA` no se implementa. Sin excepciones por urgencia: si urge, se recorta el alcance.

### 3.4 Implementación

Por defecto **el orquestador escribe inline**, aunque el cambio abarque varios archivos. El writer se delega únicamente por razón nombrada (§5). Toda desviación que aparezca durante la implementación se trata como causa A o B (§3.5); no se resuelve "sobre la marcha".

### 3.5 Verificación y triaje de fallos

Un fallo de verificación **no autoriza a modificar código hasta poner verde**. Primero se clasifica:

| Causa | Cuándo | Acción |
| --- | --- | --- |
| **A** | La especificación estaba mal o incompleta | Volver a diseño: corregir el `S#` con la razón registrada, después el código |
| **B** | El código no cumple la especificación | Corregir solo el código; el `S#` no se toca |
| **C** | La prueba no verifica lo que el `S#` pide | Corregir solo la prueba; `S#` y código no se tocan |

Prohibido: cambiar especificación y código en el mismo paso para dejar una prueba en verde · ajustar el comportamiento a lo ya implementado · deshabilitar pruebas que estorban. La causa se registra: `falló S7 · causa B · se corrigió la validación de entrada`.

No exige volver a diseño un refactor interno sin cambio de contrato, formato, estilo o una optimización sin efecto observable.

### 3.6 Review nativo (RDD)

Corre solo si `gentle-ai review assess` marca `review_due: high_risk` o si el usuario lo pide explícitamente. Cuando entra: se eligen las lentes pertinentes (no las cuatro por reflejo), se congela el candidato, se pide consentimiento, corren las lentes, hay **una** corrección acotada como máximo y el cierre emite un recibo.

**El review no autoriza entregar.** Push, PR y merge siguen siendo decisión del usuario.

---

## 4. Riesgo y verificación

### 4.1 Ítems de alto riesgo

Un cambio es de alto riesgo si toca:

1. Datos o efectos irreversibles que no se pueden reconstruir (migraciones, borrado o cambio de datos existentes, formatos persistidos).
2. Seguridad: autenticación, permisos, credenciales, secretos, guards, sandbox.
3. Contratos que otros consumen: API pública, flags de CLI, formatos de configuración, exports publicados.
4. Concurrencia: locks, carreras, orden asíncrono.
5. Entrega o entorno: instaladores, release, CI, deploy, dependencias.
6. Ningún test detectaría una regresión de lo que cambia.

Todo cambio cierra con una línea `Risk: item N (motivo)` o `Risk: none`.

### 4.2 Tres niveles de verificación

| Nivel | Quién | Cuándo |
| --- | --- | --- |
| **1. Propia** | Quien escribió | Siempre: test enfocado + suite, una vez cada uno |
| **2. Independiente** | `gentle-ai-verify` | Solo si el cambio nombra un ítem de alto riesgo (§4.1) |
| **3. Adversarial** | 1–4 lentes + refuter | Solo si `review_due` o pedido explícito |

La corrección tiene cota: **un lote** que arregla todos los bloqueantes y **un recheck** limitado a esos bloqueantes. No existe "loop hasta que quede limpio".

### 4.3 Regla de oro

**Sin evidencia ejecutable de punta a punta, el incremento no está terminado.** Documentos, diseños, suites verdes o compilaciones correctas no sustituyen la demostración del flujo real funcionando. Es el paso que no se puede simular.

---

## 5. Cuándo se delega

| Disparador | Agente | Condición real |
| --- | --- | --- |
| **Mapeo** | `gentle-ai-explore` | No alcanza con un lote acotado de lectura (~3 llamadas / ~10k tokens) |
| **Escritura** | `gentle-ai-worker` | Solo por: (a) paralelismo de unidades independientes con superficies de edición disjuntas, o (b) respaldo de contexto (~150k tokens) |
| **Verificación** | `gentle-ai-verify` | Solo si el cambio nombra un ítem de alto riesgo |
| **Por acción** | worker fresco | Suites largas, builds, instalaciones |
| **Contexto** | cualquiera | Hilo principal saturado |

Regla dura: **cantidad de archivos, líneas o "riesgo percibido" no disparan delegación.** Un cambio de ~100 líneas se escribe inline; delegarlo cuesta más de lo que ahorra.

Todo worker recibe: tarea, `S#` vinculados, superficie de edición exacta, comandos de verificación autorizados y la instrucción de cerrar con `## Key Learnings`.

---

## 6. Skills

Instrucciones especializadas que se cargan **antes** de trabajar. Catálogo en `~/.agents/skills`; el bloque `<available_skills>` de cada sesión es la lista autoritativa.

| Fase | Skills |
| --- | --- |
| **Intake / diseño** | `repo-intake-and-plan`, `codebase-design`, `domain-modeling`, `cognitive-doc-design` |
| **Implementación** | `tdd`, `work-unit-commits`, `chained-pr`, `go-testing` |
| **Calidad / review** | `code-review`, `judgment-day`, `diagnosing-bugs`, `improve-codebase-architecture` |
| **Frontend** | `frontend-design` |
| **Herramientas** | `find-docs`, `context7-mcp`, `agent-browser`, `opencode`, `report`, `git-guardrails-claude-code` |
| **Meta** | `skill-creator`, `skill-improver`, `skill-registry` |

Resolución: el orquestador consulta el registro (`.atl/skill-registry.md` o Engram), matchea por contexto de archivo y de tarea, y pasa las skills al subagente en `## Skills to load before work`. El subagente las carga con la tool `skill` antes de tocar nada.

---

## 7. MCP, memoria y plugins

| Servidor / plugin | Aporta | Uso en el flujo |
| --- | --- | --- |
| **`engram`** (MCP) | Memoria persistente | Decisiones, bugs y descubrimientos; recuperación tras compactación; resumen de cierre |
| **`context7`** (MCP) | Documentación actualizada de librerías | Antes de escribir contra una API que puede haber cambiado |
| **`chrome-devtools`** (MCP) | Automatización de navegador | Verificación de UI real |
| `opencode-review-transport` | Transporte del motor RDD | Ata a los agentes `review-*` |
| `engram.ts` | Inyección de memoria en sesión | Contexto entre sesiones |
| `skill-registry.ts` | Índice de skills | Resolución de skills |
| `model-variants.ts` | Variantes de modelo | Selección de modelo |
| `telemetry-runtime.ts` | Telemetría de ejecución | Diagnóstico |

Engram tiene reglas propias: guardado **proactivo** y **entrega garantizada** (guardar memoria nunca reemplaza la respuesta al usuario).

---

## 8. Permisos y salvaguardas

| Regla | Efecto |
| --- | --- |
| `edit: deny` sobre `.env`, `.ssh`, `*.pem`, `*.key`, `credentials*`, `secrets` | Un agente no puede escribir secretos |
| `bash: deny` sobre `git clean -f`, `git push --force`, `chmod -R 777`, `chown -R` | Destrucción bloqueada de origen |
| `bash: ask` sobre `git push`, `git branch -D`, `find -delete` | Consulta al usuario antes |
| `question: allow` | Puede detenerse y preguntar |
| `task: allow` con lista blanca | Solo puede delegar a los 12 agentes nombrados |

Además rige la regla del proyecto: **push a `main` dispara deploy automático al servidor de pruebas** (`AGENTS.md` §Reglas de Despliegue). Ningún agente pushea sin autorización explícita.

---

## 9. Precedencia de reglas

```text
Pedido explícito del usuario
  ↓
Reglas del proyecto (AGENTS.md, development-model.md, ADRs)
  ↓
Protocolo del arnés (este documento, ODD)
```

El arnés nunca pisa una decisión del usuario. Las reglas del proyecto nunca se relajan para acomodar al arnés.

---

## 10. Gates humanos

1. Decisión de producto abierta → una pregunta, y se detiene.
2. `git push` → lo pide, nunca lo asume.
3. Operaciones destructivas (`git branch -D`, borrado de datos) → las pide.
4. Review con consentimiento de candidato → presenta el menú completo de opciones.
5. Fin de incremento → reporta evidencia y espera el siguiente alcance.

---

## 11. Errores que este flujo existe para evitar

Registrados tras descartar la implementación de autenticación (review `R-004`, 2026-11-04):

| Error | Regla que lo bloquea |
| --- | --- |
| Login sin credencial persistente: el flujo no funcionaba de punta a punta | §4.3 — sin evidencia ejecutable no está terminado |
| Parámetros de hashing invertidos que ningún test detectaba | §4.3 — el test debe verificar el efecto real, no el prefijo |
| Credenciales de administrador por defecto en código | §4.1 ítem 2 — seguridad es alto riesgo |
| Especificación en un commit huérfano, fuera de la rama del código | §3.3 — la especificación vive en la misma rama |
| Código ajustado para que coincidiera con la implementación en vez de la especificación | §3.5 causa B — se corrige el código, no la regla |
| Parche aplicado sobre la marcha para tapar una prueba en rojo | §3.5 — triaje obligatorio antes de tocar código |
| Test heredado deshabilitado y declarado "preexistente" | §3.5 — deshabilitar una verificación exige cambio de `S#` |
| Etapas de documentación construidas antes que el software funcionara | `development-model.md` regla 9 — sin cascada disfrazada |
| Implementación sin criterio de aceptación ejecutable (solo "funcional") | §2.3 / §3.3 — sin `Verificación` no se implementa |
| Spec implementada sin pasar revisión gate (`APTA`) | §2.4 / §3.3-bis — gate previo al código obligatorio |

---

## 12. Verificación del estado real del arnés

Antes de asumir que este documento sigue siendo cierto:

```bash
gentle-ai --version                      # versión del arnés
gentle-ai review mode status             # estado del motor de review (read-only)
ls ~/.agents/skills                      # catálogo de skills
grep -c '^      "' ~/.config/opencode/opencode.jsonc   # roster de agentes
```

Snapshot del 2026-11-04: `gentle-ai 4.3.1`, review `on (decided by global)`, 22 skills, 3 MCP, 5 plugins, 12 subagentes.

Si alguno de esos valores cambió, **actualizar este documento o marcarlo obsoleto**. No se describen capacidades que la configuración no tenga.

---

## 13. Referencias

- [`development-model.md`](development-model.md) — modelo iterativo e incremental (norma principal)
- [`../../AGENTS.md`](../../AGENTS.md) — reglas de despliegue, entorno y convenciones
- [`../architecture.md`](../architecture.md) — arquitectura vigente
- [`../decisions/`](../decisions/) — decisiones arquitectónicas (ADRs)
