# AGENTS.md — Interveloz

Instrucciones para agentes de código con IA (OpenCode y similares) que trabajen en este repositorio. Solo contexto no explícito — aquí no hay consejos generales.

## Estado

Base de plataforma empresarial (etapa 1, aún sin funcionalidades de negocio): backend Spring Boot 4 + Flowable 8 BPMN + PostgreSQL 18 + frontend React 19/Vite, todo construido y ejecutado en Docker Compose. Consulta `README.md`, `docs/architecture.md` y `docs/decisions/` para obtener el panorama completo; el registro de etapas de trabajo ODD está en `odd/tasks/`.

## Modelo de Desarrollo (obligatorio)

**El proyecto se desarrolla de forma iterativa, incremental y guiada por especificación.** Norma completa: [`docs/process/development-model.md`](docs/process/development-model.md).

**Mapa operativo del arnés** — agentes, subagentes, skills, niveles de verificación, disparadores de delegación y gates humanos: [`docs/process/workflow.md`](docs/process/workflow.md). **Lectura obligatoria antes de delegar, revisar o iniciar un incremento.** Antes de asumir que sigue vigente, verificar el estado real (§12 de ese documento).

Todo agente que implemente en este repositorio cumple estas reglas:

1. **Especificación primero.** Ningún cambio de comportamiento se implementa sin una regla escrita (`S#`) con criterio de aceptación ejecutable, redactada **antes** de la primera línea de código de ese incremento.
2. **La documentación es la fuente de verdad.** El código es su consecuencia verificable. Si código y especificación discrepan, el defecto está en el código salvo que se demuestre lo contrario por triaje (§4).
3. **Co-locación.** La especificación vive en la misma rama que el código que la cumple, y la documentación de lo que cambia se actualiza en el mismo incremento. Prohibido en commits huérfanos, ramas paralelas o documentos externos: una especificación que no es ancestro del código no existe.
4. **Un fallo de verificación no autoriza un parche.** Primero se clasifica la causa: **A** la especificación estaba mal → volver a diseño y corregir el `S#` antes del código; **B** el código se desvió → corregir solo el código; **C** la prueba mide otra cosa → corregir solo la prueba. La causa se registra. Prohibido cambiar especificación y código en el mismo paso para dejar una prueba en verde, y prohibido deshabilitar pruebas que estorban.
5. **Corte vertical.** Cada incremento atraviesa la cadena completa (base de datos → backend → API → frontend). No se entregan capas aisladas ni "el backend ya está, falta el frontend".
6. **Sin evidencia ejecutable no está terminado.** El cierre exige demostrar el flujo funcionando con peticiones reales y estado persistido real. Documentos, diseños o suites verdes no sustituyen esa demostración.
7. **Incremento acotado.** Una funcionalidad o un cambio de comportamiento por iteración; si no entra, se recorta el alcance.
8. **Se arranca desde verde.** No se empieza un incremento con build, suite o entorno roto: primero se restaura.
9. **Sin cascada disfrazada.** Prohibido planificar etapas cuyo único entregable sean documentos sin software. La especificación se escribe primero, pero por incremento y junto al código, nunca como una fase que se aleja del software que la verifica.
10. **Alcance honesto.** Lo que no se puede demostrar funcionando se reduce hasta que pueda. Nunca se marca como completo lo que no se verificó.
11. **El flujo se consulta, no se improvisa.** Antes de delegar a un subagente, pedir un review o declarar un incremento cerrado, revisar `docs/process/workflow.md`. Si el arnés instalado no coincide con lo que ese documento describe, se actualiza el documento antes de seguir.

## Reglas de Despliegue y Control de Versiones

**Estas reglas son obligatorias para cualquier agente que opere en este repositorio:**

1. **Commit local no implica deployment**
   - Los commits locales son parte del desarrollo normal.
   - Un agente puede crear commits autorizados durante la implementación de tareas.
   - El deployment solo ocurre cuando se hace push a `main` en el repositorio remoto.

2. **Push a `main` implica deployment automático al servidor de pruebas**
   - El workflow `.github/workflows/deploy-test.yml` se dispara automáticamente en `push` a `main`.
   - El despliegue se ejecuta en el self-hosted runner del servidor de pruebas.
   - No hay confirmación adicional: el push *es* la autorización de despliegue.

3. **Ningún agente debe hacer push sin autorización explícita del usuario**
   - Un agente puede preparar commits, pero **nunca** ejecutar `git push` sin que el usuario lo autorice expresamente.
   - La autorización debe ser verbal/explícita en la conversación ("haz push", "autorizo el push", etc.).

4. **Ningún agente debe ejecutar manualmente un deployment sin autorización explícita**
   - No invocar `workflow_dispatch` vía API/CLI.
   - No ejecutar `docker compose` u otros comandos de despliegue en el servidor.
   - El deployment automático (push a main) o manual (usuario en UI de GitHub) son los únicos caminos válidos.

5. **Secretos y credenciales**
   - Nunca almacenar contraseñas, tokens, claves SSH, `.env` real, credenciales PostgreSQL o GitHub en el repositorio.
   - El archivo `.env` del servidor reside en `/opt/interveloz/.env` y **no** se versiona.
   - El `.gitignore` ya excluye `.env`; mantener esa regla.

## Particularidades del entorno (verificadas en este host)

- El repositorio reside en una **unidad de red (`Z:` = SMB/UNC)**. Docker Desktop **no puede realizar montajes bind de rutas de red** — los montajes desde este repositorio llegan VACÍOS dentro de los contenedores. Por lo tanto: no hay montajes bind de código fuente del host (sin recarga en caliente del frontend; reconstruir con `docker compose build frontend`), y los scripts de inicialización de BD en `/docker-entrypoint-initdb.d` no son fiables aquí (`scripts/db-init-test.ps1` utiliza `docker exec` en su lugar). Si el repositorio se traslada a un disco local, los montajes bind volverán a estar disponibles.
- **HMR (Hot Module Replacement) deshabilitado en frontend**. Vite intenta abrir un WebSocket hacia `localhost:5174` (puerto host) desde el navegador, pero el contenedor expone el puerto 5173 y el mapeo de puertos + el entorno de red SMB provocan desconexiones continuas y errores `ERR_NETWORK_CHANGED` en la consola del navegador. Como no hay bind-mounts, HMR de todas formas no puede detectar cambios en caliente. Configuración aplicada: `HMR_ENABLED=false` en `docker-compose.yml` (servicio `frontend`) y `vite.config.ts` con `hmr: false` cuando la variable está en `false`. Flujo de trabajo: modificar código → `docker compose build frontend` → recargar navegador.
- Sin JDK local, sin Maven: nunca ejecutes `java`, `mvn` o `javac` localmente; todo se compila dentro de Docker (etapa de construcción `maven:3.9-eclipse-temurin-21`).
- La política de ejecución de PowerShell bloquea scripts no firmados: los scripts `npm*.ps1` y los del repositorio requieren `powershell -ExecutionPolicy Bypass -File ...` o `npm.cmd` en lugar de `npm`.
- Git requiere una excepción `safe.directory` para este recurso compartido (discrepancia de propietario de la ruta UNC; configurada una sola vez en la configuración global).

## Comandos de desarrollo verificados

```powershell
docker compose up -d                          # db + backend + frontend
docker compose build backend                  # reconstruir backend (el caché de capas de Maven/Docker agiliza las reconstrucciones)
docker compose build frontend                 # reconstruir frontend tras cambios en el código fuente
docker compose logs -f backend                # seguir registros (logs)
powershell -ExecutionPolicy Bypass -File scripts/db-init-test.ps1   # idempotent, crea interveloz_test
docker compose --profile test run --build --rm backend-test         # suite completa de backend contra PostgreSQL real (salida 0 = correcto)
docker compose down -v                        # detener Y eliminar el volumen db-data (destructivo)
```

- Las pruebas de backend se ejecutan en el servicio dedicado `backend-test` de compose contra PostgreSQL real, NO H2 — los scripts de esquema de Flowable 8 son incompatibles con el H2 gestionado de Boot 4 (tipo `IDENTITY`; ver ADR-0006). No reintroducir H2 para pruebas de contexto completo.
- La construcción de la imagen de tiempo de ejecución se ejecuta intencionadamente con `-DskipTests` (la etapa de construcción de Docker no puede alcanzar el contenedor de la BD). Las pruebas residen en `backend-test`.
- `docker compose run` NO reconstruye una imagen modificada a menos que se pase `--build` — los fallos por imágenes desactualizadas parecen problemas de configuración.
- Verificación de construcción del frontend: `docker run --rm --network none interveloz-frontend npm run build` (tsc strict + vite).

## Emparejamiento de versiones (restringido)

Flowable OSS 8.0.0 requiere Spring Boot 4 / Framework 7 (se retiró el soporte para Boot 3) y fue construido contra 4.0.x — mantener `spring-boot-starter-parent 4.0.x` hasta que un paquete de servicio de Flowable admita explícitamente 4.1. Java 21. Versiones documentadas en ADR-0002; no actualizar sin aviso.

## Convenciones que difieren de las predeterminadas

- La superficie de la API es pequeña y tipada: todas las entradas/salidas son a través de registros DTO; la estructura de error es fija `{"timestamp","status","error","message","path"}` mediante el único `@RestControllerAdvice`. No omitir los `services` en los controladores (sin acceso a repositorios, sin acceso a Flowable).
- Los datos de negocio nunca deben residir en las tablas de Flowable: las entidades van a `entity/` + repositorios de Spring Data; Flowable solo posee su esquema `ACT_*`; las claves/constantes de proceso residen en `workflow/`.
- Spring Security es intencionadamente stateless con `permitAll` en esta etapa (ADR-0004) — señalar cualquier trabajo orientado a despliegue como requiriente de autenticación real previa.
- El proceso BPMN de demostración `demoReview` es la prueba técnica de toda la cadena; mantener `src/main/resources/processes/` como la ubicación de las definiciones de procesos.
- La configuración de la BD se realiza únicamente por variables de entorno (`DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD`); nunca hardcodear credenciales o secretos.

## Convenciones Frontend — Patrón Fetch / Read Separation (TD-004)

**OBLIGATORIO para todo agente que cree o modifique componentes React que consuman APIs.**

### Regla
**Nunca mezclar en un mismo `useEffect` la ejecución de la petición (`run()`) y la lectura de la respuesta (`data`).**  
Usar **dos `useEffect` separados**: uno para FETCH (disparar), otro para READ (procesar).

### Ejemplo obligatorio

```tsx
// ❌ PROHIBIDO — Causa bucle infinito (DoS)
useEffect(() => {
  if (result.data) { /* ... */ }
  result.run();
}, [result.data]);

// ✅ REQUERIDO — Separación estricta

// 1. FETCH: solo dispara; depende de evento real (userEmail, ruta, click, etc.)
useEffect(() => {
  if (!trigger) return;
  void result.run();           // usa .run (useCallback estable)
}, [trigger, result.run]);

// 2. READ: solo lee data; NUNCA llama a run()
useEffect(() => {
  if (!result.data) return;
  // procesar datos, derivar estado, navegar si error 404/403
}, [result.data, trigger]);
```

### Referencia rápida para code review

| ❌ Rechazar si el effect que llama a `run()` depende de: | ✅ Aprobar si usa: |
|---------------------------------------------------------|-------------------|
| `result` (objeto completo)                              | `result.run`      |
| `result.data`                                           | Dos effects separados |
| `result.loading` / `result.error`                       | Disparador real (props, router, user action) |
| Función inline `() => ...`                              | `useCallback` fuera |

### Dónde aplicar
- `hooks/useAsync.ts` y componentes que lo usen
- `services/apiClient.ts` llamadas directas
- Páginas: `UsersPage`, `RolesPage`, `DashboardPage`, `SystemStatusPage`, `LoginPage`
- Layouts: `DashboardLayout`

> Documentación completa: `docs/architecture.md` → sección "Patrón Fetch / Read Separation en Frontend (TD-004)"

---

## Preferencias de comunicación

- **Idioma**: Español neutral, sin regionalismos ni acentos.
- **Artefactos tecnicos**: Espanol neutral sin acentos (codigo, comentarios, UI, documentacion, commits, pruebas).
- Toda la comunicacion con el usuario debe ser en espanol neutral sin acentos.

---

## Reglas de Verificación Estricta (OBLIGATORIAS)

Estas reglas evitan el error de asumir que algo funciona sin trazar la cadena completa.

### 1. Trazabilidad completa antes de afirmar "funciona"
**NUNCA digas que una funcionalidad está implementada o que un permiso funciona sin haber verificado la cadena completa:**

```
Base de Datos → Repository → Service → Security Config → Filter → UserDetails → Authorities → @PreAuthorize → Controller
```

Si falta **cualquier eslabón**, la funcionalidad **NO funciona**. No asumas. Verifica cada paso con evidencia (grep, logs, queries, requests reales).

### 2. Prohibido asumir por presencia parcial
- ❌ "El permiso está en la BD y el controlador tiene @PreAuthorize → funciona"
- ❌ "El JWT tiene el claim permissions → Spring Security lo usa"
- ✅ Verificar: `AuthService.loadUserByUsername()` **carga autoridades reales** desde BD
- ✅ Verificar: `JwtAuthenticationFilter` **pasa authorities** al SecurityContext
- ✅ Verificar: Request real con token nuevo devuelve 200, no 403

### 3. Spring Security: authorities ≠ JWT claims
Spring Security **ignora** el claim `"permissions"` del JWT para `@PreAuthorize("hasAuthority(...)")`.
Solo usa `UserDetails.getAuthorities()`. Si `AuthService` hardcodea `.authorities("USER")`, **todos los permisos granulares fallan** aunque el JWT los tenga.

### 4. Verificación con evidencia ejecutable
Antes de cerrar una tarea o decir "listo":
- Ejecutar el request real (curl, Postman, UI) con token **recién generado** (login fresco)
- Confirmar código de respuesta y comportamiento esperado
- Si es permiso: probar con usuario que LO tiene y usuario que NO lo tiene

### 5. Cero mentiras, cero excusas
- Si no verificaste la cadena completa: **di "no verifiqué X, lo hago ahora"**
- Si asumiste y fallaste: **reconoce el error exacto**, no culpes al plan, a la lista de tareas, ni al usuario
- El usuario no tiene por qué auditar tu trabajo; tú debes entregarlo verificado

---

## Protocolo de Inicio Obligatorio

**Al iniciar CUALQUIER sesión en este repositorio:**

1. **Leer completo `AGENTS.md`** (este archivo) — no saltarse secciones
2. **Leer `docs/process/development-model.md`** — norma vinculante
3. **Leer `docs/process/workflow.md`** — mapa operativo del arnés
4. **Verificar estado real** con `git status`, `docker compose ps`, `mem_context` (Engram)
5. **Solo entonces** responder al usuario o empezar trabajo

No hay "empezar a trabajar y luego leer". **Leer primero, trabajar después.**

---

## Cumplimiento Estricto de Instrucciones del Usuario

- Las instrucciones del usuario en la conversación **tienen prioridad** sobre cualquier default del agente
- Si el usuario dice "verifica X", se verifica X **con evidencia**, no se asume
- Si el usuario dice "no me mientas", se entiende como: **trazabilidad completa obligatoria, cero asumidos**
- Cualquier desviación se reconoce inmediatamente y se corrige
