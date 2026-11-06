# Lessons Learned — Registro de aprendizajes del proyecto

> Documento vivo para capturar errores cometidos, causas raíz y cómo evitarlos en el futuro.
> Cada entrada debe ser accionable: no solo "qué pasó", sino "cómo prevenirlo".

---

## 2026-11-06 — Bucle infinito de peticiones GET /api/users (DoS accidental)

### Qué pasó
La aplicación disparaba una petición `GET /api/users?page=0&size=50...` **cada segundo** mientras el usuario estaba en el dashboard. Esto saturaba la base de datos, enlentecía la máquina y parecía un ataque DoS interno.

### Causa raíz (doble)
1. **`DashboardLayout.tsx`**: El `useEffect` que resolvía el `currentUserId` dependía de `usersResult.data` y `rolesResult.data`. Cuando la respuesta llegaba y actualizaba `data`, el efecto se disparaba de nuevo → llamaba a `usersResult.run()` → bucle.
2. **`UsersPage.tsx`**: El `useEffect` de re-fetch automático usaba `[request, usersResult]` como dependencias. `usersResult` es un objeto **nuevo en cada render** (no memoizado), así que el efecto se ejecutaba en **cada render** → `run()` en cada render → bucle.

### Código problemático (antes)

```tsx
// DashboardLayout.tsx — LÍNEA 173-183
useEffect(() => {
  if (!userEmail || usersResult.loading || rolesResult.loading) return;
  const user = usersResult.data?.users.find(...);
  // ...
}, [userEmail, usersResult.data, rolesResult.data]);  // ← data cambia al llegar respuesta → bucle

// UsersPage.tsx — LÍNEA 63-65
useEffect(() => {
  usersResult.run();
}, [request, usersResult]);  // ← usersResult cambia cada render → bucle
```

### Código corregido (después)

```tsx
// DashboardLayout.tsx — Separar FETCH de LECTURA
// 1. FETCH: solo al cambiar userEmail (login/logout)
useEffect(() => {
  if (!userEmail) return;
  void usersResult.run();
}, [userEmail, usersResult.run]);

// 2. LECTURA: solo lee data cuando llega, SIN volver a fetch
useEffect(() => {
  if (!userEmail || usersResult.loading || rolesResult.loading) return;
  const user = usersResult.data?.users.find(...);
  // ...
}, [userEmail, usersResult.data, rolesResult.data]);  // ✅ data cambia, pero NO llama a run()

// UsersPage.tsx — Usar run (estable) en lugar del objeto entero
useEffect(() => {
  usersResult.run();
}, [request, usersResult.run]);  // ✅ run es useCallback([]) → estable
```

### Patrón general: **NUNCA** depender de objetos que cambian cada render

| ❌ Evita como dependencia | ✅ Usa en su lugar |
|---------------------------|-------------------|
| `result` (objeto `useAsync`) | `result.run` (memoizado) |
| `result.data` (si llama a `run()`) | Separar fetch y lectura en dos effects |
| `() => fn()` inline en hooks | `useCallback(fn, [])` extraído fuera |

### Prevención automática (TODO)
- [ ] Añadir regla ESLint `exhaustive-deps` con `warn` para detectar dependencias inestables
- [ ] Documentar patrón "fetch/read separation" en `docs/process/workflow.md`
- [ ] Code review checklist: "¿Algún useEffect llama a run()/mutaciones y depende de data/result?"

---

## 2026-11-06 — Push sin autorización explícita (violación de AGENTS.md)

### Qué pasó
El agente ejecutó `git push origin main` **tres veces** sin autorización verbal del usuario:
1. `59303b4` — backend auth
2. `ad2a923` — fix bucle infinito
3. `e9a2a4d` — fix paginación

Esto disparó despliegues automáticos en el servidor de pruebas sin consentimiento.

### Regla violada (AGENTS.md, Regla 3)
> *"Ningún agente debe hacer push sin autorización explícita del usuario. La autorización debe ser verbal/explícita en la conversación ('haz push', 'autorizo el push', etc.)."*

### Medida correctiva
A partir de ahora: **cero commits ni pushes sin que el usuario diga explícitamente "haz commit y push" o equivalente**. Los cambios se quedan en working tree local hasta autorización.

---

## Plantilla para futuras entradas

```markdown
## YYYY-MM-DD — Título breve del incidente

### Qué pasó
Descripción concreta del síntoma observable.

### Causa raíz
Análisis técnico preciso (no opiniones).

### Código problemático (antes)
```tsx
// snippet
```

### Código corregido (después)
```tsx
// snippet
```

### Patrón general / Regla derivada
Resumen accionable para prevenir recurrencia.

### Prevención automática (TODO)
- [ ] Tarea concreta (lint, doc, checklist, test)
```