# Feature: TaskDropdown Improvements — Real Priority, Auto-Refresh, Badge Count

## Objective
Improve the TaskDropdown widget with real priority from backend, auto-refresh polling, and a dynamic badge count on the header bell icon.

## Specs

### S1: Backend — Expose Priority and DueDate in TaskDto
- **File**: `backend/src/main/java/com/interveloz/dto/TaskDto.java`
- **Requirement**: Add `priority` (int) and `dueDate` (String, ISO-8601 or null) fields to TaskDto record
- **File**: `backend/src/main/java/com/interveloz/service/WorkflowServiceImpl.java` (toTaskDto method)
- **Requirement**: Populate priority from `task.getPriority()` and dueDate from `task.getDueDate()`
- **Acceptance**: GET /api/tasks returns tasks with priority and dueDate fields

### S2: Frontend — Update TaskDto Type
- **File**: `frontend/src/types/api.ts`
- **Requirement**: Add `priority?: number` and `dueDate?: string | null` to TaskDto interface
- **Acceptance**: TypeScript compiles; API response typed correctly

### S3: Frontend — useTasks Hook with Polling
- **File**: `frontend/src/hooks/useTasks.ts`
- **Requirement**: Hook that polls `GET /api/tasks` every 30 seconds, returns `{ tasks, loading, error, refetch }`
- **Acceptance**: Unit test shows hook calls API on mount, then every 30s; cleans up interval on unmount

### S4: TaskDropdown — Real Priority & DueDate Display
- **File**: `frontend/src/components/TaskDropdown.tsx`
- **Requirement**: 
  - Use `useTasks` hook instead of inline `useAsync`
  - Show priority badge from backend (ALTA/MEDIA/BAJA based on priority value)
  - Show due date formatted (e.g., "Vence: 15/11/2026 14:30") when available
  - Sort tasks by priority desc, then dueDate asc
- **Acceptance**: Dropdown shows real priority colors and due dates

### S5: Header Bell Badge — Dynamic Count
- **File**: `frontend/src/layouts/DashboardLayout.tsx`
- **Requirement**: 
  - Bell icon shows badge with count of pending tasks (from useTasks)
  - Badge hidden when count is 0
  - Badge updates automatically with polling
- **Acceptance**: Bell shows "3" when 3 pending tasks, hidden when 0

## Tasks

| ID | Spec | Route | Description | Status |
|----|------|-------|-------------|--------|
| T1 | S1 | inline | Add priority & dueDate to backend TaskDto + populate in WorkflowServiceImpl | ✅ |
| T2 | S2 | inline | Update frontend TaskDto type | ✅ |
| T3 | S3 | inline | Create useTasks hook with 30s polling | ✅ |
| T4 | S4 | inline | Refactor TaskDropdown to use useTasks, show real priority & dueDate | ✅ |
| T5 | S5 | inline | Add dynamic badge count to header bell icon | ✅ |

## Log

### L1 (2026-11-07)
User requested Phase 2: improve TaskDropdown with real priority, auto-refresh, and badge count. Current implementation hardcodes priority by array index and has static red dot on bell.

### L2 (2026-11-07)
All 5 tasks completed:
- T1: Added priority (Integer) and dueDate (String) to backend TaskDto record; populated from task.getPriority() and task.getDueDate() in WorkflowServiceImpl.toTaskDto
- T2: Added priority?: number | null and dueDate?: string | null to frontend TaskDto interface
- T3: Created frontend/src/hooks/useTasks.ts with 30s polling, refetch support, priority-based sorting, plus helpers getTaskPriorityInfo() and formatDueDate()
- T4: Refactored TaskDropdown.tsx to use useTasks hook; shows real priority badge (ALTA/MEDIA/BAJA with red/amber/blue colors), due date formatted as "Vence: dd/mm/yyyy hh:mm", sort by priority desc then dueDate asc
- T5: Header bell icon now shows dynamic badge count (e.g., "3") when pending tasks > 0, hidden when 0; updates automatically via polling

Verified: GET /api/tasks returns tasks with priority (50) and dueDate (null) fields. Frontend TypeScript compiles. Backend Docker image builds successfully.