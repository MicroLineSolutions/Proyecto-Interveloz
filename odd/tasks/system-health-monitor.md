# Feature: System Health Monitor in Header

## Objective
Replace static/hardcoded health badges in the top header with real-time health data from `GET /api/health`.

## Specs

### S1: Health Hook
- **File**: `frontend/src/hooks/useSystemHealth.ts`
- **Requirement**: Hook that polls `GET /api/health` every 30 seconds and returns `{ status: 'UP'|'DOWN', components: Record<string, 'UP'|'DOWN'>, loading: boolean, error: Error|null }`
- **Acceptance**: Unit test shows hook calls API on mount, then every 30s; cleans up interval on unmount

### S2: Header Integration
- **File**: `frontend/src/layouts/DashboardLayout.tsx`
- **Requirement**: Replace lines 350-358 (two static "Base de datos activa" / "Sistema API en línea" badges) with dynamic badges from `useSystemHealth()`
- **Acceptance**: 
  - When `status === 'UP'`: show green badges for each component that is UP
  - When `status === 'DOWN'`: show red badge for overall, red for failed components, green for healthy ones
  - Show "Cargando..." while loading (first render only)
  - Show "Error" state if API fails

### S3: Visual States
- **UP component**: Green dot + label (e.g., "Base de datos: Activa")
- **DOWN component**: Red dot + label (e.g., "Base de datos: Inactiva")
- **Global DOWN**: Additional red banner or toast notification (optional, can be follow-up)

### S4: Permissions
- Health endpoint is public (no auth required per S4)
- Hook should work without JWT

## Tasks

| ID | Spec | Route | Description |
|----|------|-------|-------------|
| T1 | S1 | inline | Create `useSystemHealth.ts` hook with 30s polling |
| T2 | S2 | inline | Integrate hook in `DashboardLayout.tsx` header |
| T3 | S3 | inline | Style dynamic badges (green/red dots, labels) |

## Log

### L1 (2026-11-07)
User requested Phase 1: connect header monitors to real `/api/health` endpoint. Current badges are hardcoded green.