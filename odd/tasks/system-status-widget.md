# Feature: SystemStatusWidget + Dedicated Page + WebSocket

## Objective
Create a comprehensive system status dashboard with a dedicated page, detailed widget, and optional WebSocket for real-time updates.

## Specs

### S1: SystemStatusWidget Component
- **File**: `frontend/src/components/SystemStatusWidget.tsx`
- **Requirement**: Reusable widget showing detailed health status for each component (database, flowable) with:
  - Component name, status (UP/DOWN), last checked timestamp
  - Expandable details: latency, version info, connection pool stats (if available)
  - Visual indicators: green/red dots, status badges
  - "Actualizar ahora" button to trigger manual refresh
- **Acceptance**: Widget displays all component details; manual refresh works

### S2: Dedicated System Status Page
- **File**: `frontend/src/pages/SystemStatusPage.tsx`
- **Route**: `/system-status` (protected, requires `DASHBOARD_ACCESO` or dedicated permission)
- **Requirement**: Full-page layout with:
  - Header: "Estado del Sistema" + global status badge
  - Grid of SystemStatusWidget cards for each component
  - Historical uptime chart placeholder (future enhancement)
  - Last updated timestamp
- **Acceptance**: Page accessible at `/system-status`; shows all components with details

### S3: Router Integration
- **File**: `frontend/src/App.tsx` (or router config)
- **Requirement**: Add `/system-status` route with lazy loading
- **Sidebar**: Add "Estado del Sistema" menu item (visible to roles with DASHBOARD_ACCESO)
- **Acceptance**: Navigation works; sidebar item appears for authorized roles

### S4: WebSocket for Real-Time Updates (Optional)
- **Backend**: `backend/src/main/java/com/interveloz/websocket/HealthWebSocketHandler.java`
- **Endpoint**: `ws://localhost:8081/api/health/ws`
- **Requirement**: Server pushes health updates when component status changes
- **Frontend**: `frontend/src/hooks/useHealthWebSocket.ts`
- **Requirement**: Connects to WebSocket, falls back to polling if unavailable
- **Acceptance**: Real-time updates without polling delay (nice-to-have)

## Tasks

| ID | Spec | Route | Description | Status |
|----|------|-------|-------------|--------|
| T1 | S1 | inline | Create SystemStatusWidget component | ✅ |
| T2 | S2 | inline | Create SystemStatusPage with full layout | ✅ |
| T3 | S3 | inline | Add route + sidebar integration | ✅ |
| T4 | S4 | — | (Optional) WebSocket backend + frontend hook | — (deferred) |

## Log

### L1 (2026-11-07)
User requested Phase 3 after completing Phases 1-2. Phase 3 adds SystemStatusWidget, dedicated page, and optional WebSocket.

### L2 (2026-11-07)
All 3 tasks completed:
- T1: Created `frontend/src/components/SystemStatusWidget.tsx` — reusable widget showing component health with green/red dots, expandable details (last checked, latency, global status), manual refresh button, compact mode for header badges
- T2: Created `frontend/src/pages/SystemStatusPage.tsx` — full page at `/system-status` with header, global status badge, last updated timestamp, component grid (widget + uptime chart placeholder), system info footer. Protected by `DASHBOARD_ACCESO` permission.
- T3: Added `/system-status` route in App.tsx; added "Estado del Sistema" sidebar nav item visible to roles with DASHBOARD_ACCESO; added `animate-slide-down` animation to styles.css
- T4: WebSocket deferred — optional enhancement, polling covers real-time needs adequately for now

### L3 (2026-11-07) — Bugfix: Proxy Vite para /api en Docker
- **Problema**: `vite.config.ts` leía `process.env.BACKEND_ORIGIN` en tiempo de compilación, pero el contenedor de desarrollo lo tiene disponible solo en runtime. El frontend hacía `GET http://localhost:5174/api/health` sin proxy, recibiendo 401.
- **Corrección**: Reescrito `vite.config.ts` usando `loadEnv()` de Vite para leer `BACKEND_ORIGIN` y `HMR_*` en runtime. El proxy `/api` → `http://backend:8080` (Docker) funciona correctamente.
- **Verificación**: `GET /api/health`, `GET /api/tasks`, login y todos los endpoints responden correctamente a través de `localhost:5174/api`.

Verified: TypeScript compiles cleanly; Vite build succeeds; frontend container deploys successfully; all API endpoints work through the Vite proxy.