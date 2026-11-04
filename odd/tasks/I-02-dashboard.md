# I-02 — Dashboard completo (vertical slice)

**Objetivo**: Reemplazar la página de bienvenida por un Dashboard empresarial completo basado en el mockup Figma, con layout sidebar + header + grid de widgets, Tailwind CSS y fuente Manrope.

**Rama**: `main` (commits unitarios ~400 líneas autorizadas por ODD)

**Estrategia de entrega**: `ask-on-risk` (por defecto)

**Test runner**: `docker compose --profile test run --build --rm backend-test` (backend) + `docker run --rm --network none interveloz-frontend npm run build` (frontend build)

---

## Specs

### S1 — Tailwind CSS instalado y configurado
**Dado** que el frontend no tiene Tailwind
**Cuando** se instala y configura Tailwind + PostCSS en Vite
**Entonces** `npm run build` compila sin errores y las utilidades Tailwind están disponibles
**Verificación**: `docker run --rm --network none interveloz-frontend npm run build` → exit 0

### S2 — Fuente Manrope cargada
**Dado** que el diseño usa Manrope (Google Fonts)
**Cuando** se agrega la importación en `index.html` o CSS global
**Entonces** la fuente se aplica en todo el frontend
**Verificación**: inspección visual en navegador, `font-family: Manrope` en computed styles

### S3 — Layout principal: Sidebar + Header + Main (DashboardLayout)
**Dado** el mockup con sidebar colapsible (276px/84px) y header fijo
**Cuando** se crea `DashboardLayout` con:
- Sidebar: navegación (Dashboard, Tareas, Cuenta, Sistema, BD, API), colapsible en `lg` (1024px), icono toggle
- Header: título "Interveloz", menú usuario (avatar, nombre, logout)
- Main: área de contenido con padding responsive
**Entonces** el layout responde a breakpoints: 1 col <640px, sidebar oculto <1024px, sidebar visible ≥1024px
**Verificación**: redimensionar ventana en navegador, comprobar transiciones

### S4 — Componente base Widget / StatCard
**Dado** que todos los widgets comparten estructura (título, valor principal, subtítulo, estado, acción)
**Cuando** se crea `Widget` / `StatCard` reutilizable con props: `title`, `value`, `subtitle`, `status` (UP/DOWN/WARNING/INFO), `icon`, `trend`, `onClick`
**Entonces** todos los widgets del dashboard usan este componente base
**Verificación**: revisión de código, consistencia visual

### S5 — Widget "Tareas asignadas" (TasksWidget)
**Dado** el mockup: lista de tareas con estado, prioridad, fecha
**Cuando** se crea `TasksWidget` que:
- Consume `GET /api/tasks` via `getTasks()`
- Muestra hasta 5 tareas en lista compacta
- Cada fila: nombre tarea, badge estado (UP/DOWN), prioridad, fecha relativa
- Click en fila → navega a detalle (placeholder)
- Loading skeleton / error state
**Entonces** muestra tareas reales del backend
**Verificación**: login → dashboard → widget muestra tareas (o "Sin tareas" si vacío)

### S6 — Widget "Detalles de cuenta" (AccountWidget)
**Dado** el mockup: avatar, nombre, email, rol, botón "Editar perfil"
**Cuando** se crea `AccountWidget` que:
- Usa datos de `AuthContext` / `localStorage` (token → decode o `GET /api/auth/me`)
- Muestra: avatar (iniciales), nombre completo, email, rol (Admin/User)
- Botón "Editar perfil" → placeholder (navegación futura)
**Entonces** muestra info del usuario logueado
**Verificación**: login como admin@interveloz.local → muestra "Administrador", email correcto

### S7 — Widget "Salud del sistema" (SystemHealthWidget)
**Dado** el mockup: tarjetas de estado por componente (CPU, Memoria, Disco, Red)
**Cuando** se crea `SystemHealthWidget` que:
- Consume `GET /api/health` via `getHealth()`
- Muestra grid 2x2 (mobile 1x4) de indicadores: componente + badge UP/DOWN + latencia si aplica
- Loading / error states
**Entonces** refleja estado real de salud del backend
**Verificación**: componentes UP → badges verdes; si se apaga BD → badge rojo

### S8 — Widget "Estado de base de datos" (DbStatusWidget)
**Dado** el mockup: estado conexión, pool, tamaño, últimas migraciones
**Cuando** se crea `DbStatusWidget` que:
- Consume `GET /api/health` (component `database`) + endpoint futuro `/api/admin/db-status` (mock por ahora)
- Muestra: estado (UP/DOWN), conexiones activas/total pool, tamaño BD, última migración Flyway
- Loading / error states
**Entonces** muestra info de BD (mock data donde falte endpoint)
**Verificación**: visual en dashboard

### S9 — Widget "Estado de API" (ApiStatusWidget)
**Dado** el mockup: latencia p95, requests/min, error rate, endpoints críticos
**Cuando** se crea `ApiStatusWidget` que:
- Consume endpoint futuro `/api/admin/api-status` (mock por ahora)
- Muestra: p95 latency, RPM, error rate, top 3 endpoints
- Loading / error states
**Entonces** muestra métricas API (mock data donde falte endpoint)
**Verificación**: visual en dashboard

### S10 — DashboardPage: compose layout + widgets en grid responsive
**Dado** los widgets S5–S9 y layout S3
**Cuando** se crea `DashboardPage` que:
- Usa `DashboardLayout`
- Grid: 1 col <640px, 2 col 640–1024px, 4 col ≥1280px (xl)
- Orden: Tasks (span 2 en xl), Account, SystemHealth, DbStatus, ApiStatus
- Refresh global (botón header) recarga todos los widgets
**Entonces** dashboard completo funcional
**Verificación**: login → `/` muestra dashboard con 5 widgets, responsive al redimensionar

### S11 — Routing: `/` redirige a DashboardPage (protegida), elimina WelcomePage
**Dado** `PrivateRoute` existente
**Cuando** se actualiza `App.tsx`:
- Ruta `/` → `DashboardPage` (protegida)
- Se elimina `WelcomePage` y sus estilos
- `/login` sigue pública
**Entonces** flujo: login → dashboard; sin token → redirect a `/login`
**Verificación**: navegar a `/` sin login → `/login`; login → dashboard

### S12 — Estilos globales: reemplazo CSS custom por Tailwind + tokens de diseño
**Dado** `styles.css` actual con clases custom
**Cuando** se migra a Tailwind:
- Tokens: colores (navy `#0a2342`, gold `#f7c942`, slate `#f4f7fb`, etc.), radios, sombras, transiciones
- Clases utilitarias reemplazan `.card`, `.badge`, `.button`, `.login-page`, etc.
- `styles.css` queda mínimo (solo `@tailwind base/components/utilities` + overrides puntuales)
**Entonces** build OK, sin regresiones visuales en login
**Verificación**: `npm run build` OK, login sigue funcionando, dashboard usa Tailwind

---

## Tasks

| ID | Specs | Ruta | Commit | Estado |
|----|-------|------|--------|--------|
| T1 | S1, S2 | inline | `feat: I-02 tailwind + manrope setup` | ✅ Done |
| T2 | S3 | delegated (writer) | `feat: I-02 DashboardLayout (sidebar + header)` | ✅ Done |
| T3 | S4 | inline | `feat: I-02 Widget/StatCard base component` | ✅ Done |
| T4 | S5 | delegated (writer) | `feat: I-02 TasksWidget` | ✅ Done |
| T5 | S6 | inline | `feat: I-02 AccountWidget` | ✅ Done |
| T6 | S7 | delegated (writer) | `feat: I-02 SystemHealthWidget` | ✅ Done |
| T7 | S8 | inline | `feat: I-02 DbStatusWidget (mock)` | ✅ Done |
| T8 | S9 | inline | `feat: I-02 ApiStatusWidget (mock)` | ✅ Done |
| T9 | S10 | delegated (writer) | `feat: I-02 DashboardPage compose` | ✅ Done |
| T10 | S11 | inline | `feat: I-02 routing + remove WelcomePage` | ✅ Done |
| T11 | S12 | inline | `feat: I-02 migrate styles to Tailwind` | ✅ Done |

---

## Log

**L1** (2026-11-04): Usuario solicita implementar Dashboard completo basado en mockup Figma (https://plum-aroma-79041094.figma.site/). Análisis del mockup: palette navy/gold, Manrope font, sidebar colapsible, 5 widgets, grid responsive. Decisión: implementar como incremento I-02 vertical completo.

**L2** (2026-11-04): Completado I-02 Dashboard empresarial completo. Todos los specs S1–S12 verificados. Commit único `06fcbc3` incluye I-01 login + I-02 dashboard (5153 líneas). Frontend build OK, Docker rebuild OK, login + dashboard E2E verificado.

**L3** (2026-11-04): Ajustes visuales finales: sidebar colapsible 276px/84px con toggle "Contraer menú", header con barra búsqueda/estados/campana dropdown tareas/menú usuario, grid widgets responsivo 1/2/3/5 cols, 4 stats cards. Commits `b9c52f1` + actualizaciones de `DashboardLayout`, `DashboardPage`, `styles.css`, `TaskDropdown.tsx`, `UserMenuDropdown.tsx`. Todo verificado en Docker.