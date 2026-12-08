import { useState, useCallback, useMemo, useEffect } from 'react';
import { useAsync } from '../hooks/useAsync';
import { usePermissions } from '../hooks/usePermissions';
import { Permissions } from '../types/permissions';
import type {
  TaskDto,
  TaskFilterRequest,
  AreaDto,
  CreateTaskRequest,
} from '../types/api';
import {
  getTasksFiltered,
  getAreas,
  getMyAreas,
  updateTaskStatus,
  deleteTask,
  createTask,
  updateTask,
} from '../services/api';
import { getUsers } from '../services/api';
import { TaskKanban, getDefaultKanbanColumns } from '../components/TaskKanban';
import { Pagination } from '../components/Pagination';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TaskModal } from '../components/CreateTaskModal';
import { StatusBadge } from '../components/StatusBadge';
import { formatDueDate, getTaskPriorityInfo } from '../hooks/useUserTasks';
import { getCurrentUserId } from '../services/auth';

/** Estado de la UI para notificaciones toast. */
interface Toast {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export function TasksPage() {
  // Request state para paginación, ordenación, filtros
  const [request, setRequest] = useState<TaskFilterRequest>({
    page: 0,
    size: 10,
    sort_by: 'createdAt',
    sort_dir: 'desc',
    statuses: undefined,
    area_id: undefined,
    assignee_id: undefined,
    creator_id: undefined,
    due_date_from: undefined,
    due_date_to: undefined,
    completed_only: undefined,
    overdue_only: undefined,
    object_type: undefined,
    object_id: undefined,
  });

  // View mode
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');

  // Modals
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [confirmDeleteTask, setConfirmDeleteTask] = useState<TaskDto | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editForm, setEditForm] = useState<import('../types/api').UpdateTaskRequest>({
    title: '',
    description: '',
    status: 'PENDING',
    priority: 'MEDIA',
    due_date: null,
    has_time: false,
    assignee_id: null,
    area_id: null,
    object_type: '',
    object_id: '',
    object_url: '',
  });
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Permisos del usuario actual
  const { hasPermission } = usePermissions();

  // Determinar qué permisos de visibilidad tiene el usuario
  const canSeeAll = hasPermission(Permissions.TAREAS_VER_TODAS);
  const canSeeGroup = hasPermission(Permissions.TAREAS_VER_GRUPO);
  const canSeeOwn = hasPermission(Permissions.TAREAS_VER_PROPIAS);
  const canManageAll = hasPermission(Permissions.TAREAS_EDITAR);
  const canCreate = hasPermission(Permissions.TAREAS_CREAR);

  // Fetch tasks with filters
  const tasksResult = useAsync(() => getTasksFiltered(request), true);

  // Fetch areas for filter dropdown
  const areasResult = useAsync(() => getAreas(), true);

  // Fetch user's areas for permission filtering
  const myAreasResult = useAsync(() => getMyAreas(), true);

  // Fetch users for assignee dropdown in create modal
  const usersResult = useAsync(() => getUsers({ page: 0, size: 100, sortBy: 'email', sortDir: 'asc' }), canCreate);

  // Toast helpers
  const showToast = (type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  };

  // Aplicar filtro de permisos al request
  useEffect(() => {
    if (!canSeeAll && canSeeGroup) {
      // Usuario puede ver tareas de su grupo (áreas)
      const myAreaIds = myAreasResult.data?.map((a) => a.id) ?? [];
      if (myAreaIds.length > 0) {
        // Usar la primera área del usuario como filtro
        // En una implementación más completa, se permitirían múltiples áreas
        setRequest((prev) => ({ ...prev, area_id: myAreaIds[0], page: 0 }));
      }
    } else if (!canSeeAll && !canSeeGroup && canSeeOwn) {
      // Usuario solo puede ver sus propias tareas
      // El backend filtra automáticamente por assignee_id = current_user
      setRequest((prev) => ({ ...prev, assignee_id: 'me', page: 0 }));
    } else if (canSeeAll) {
      // Admin puede ver todas - no aplicar filtro
      setRequest((prev) => ({ ...prev, area_id: undefined, assignee_id: undefined, page: 0 }));
    }
  }, [canSeeAll, canSeeGroup, canSeeOwn, myAreasResult.data]);

  // Create Task Form State
  const [createForm, setCreateForm] = useState<CreateTaskRequest>({
    title: '',
    description: '',
    status: 'PENDING',
    priority: 'MEDIA',
    due_date: null,
    has_time: false,
    assignee_id: null,
    area_id: null,
    object_type: '',
    object_id: '',
    object_url: '',
  });
  const [createLoading, setCreateLoading] = useState(false);

  const handleCreateOpen = useCallback(() => {
    const userId = getCurrentUserId();
    setCreateForm({
      title: '',
      description: '',
      status: 'PENDING',
      priority: 'MEDIA',
      due_date: null,
      has_time: false,
      assignee_id: userId,
      area_id: null,
      object_type: '',
      object_id: '',
      object_url: '',
    });
    setCreateModalOpen(true);
  }, []);

  const handleCreateClose = useCallback(() => {
    setCreateModalOpen(false);
  }, []);

  const handleCreateSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.title.trim()) {
      showToast('error', 'El título es obligatorio');
      return;
    }
    try {
      setCreateLoading(true);
      await createTask(createForm);
      showToast('success', 'Tarea creada correctamente');
      setCreateModalOpen(false);
      tasksResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al crear tarea';
      showToast('error', msg);
    } finally {
      setCreateLoading(false);
    }
  }, [createForm, tasksResult, showToast]);

  const handleEditOpen = useCallback((task: TaskDto) => {
    setEditingTaskId(task.id);
    setEditForm({
      title: task.title,
      description: task.description ?? '',
      status: task.status,
      priority: task.priority ?? 'MEDIA',
      due_date: task.due_date ?? null,
      has_time: task.has_time ?? false,
      assignee_id: task.assignee_id ?? null,
      area_id: task.area_id ?? null,
      object_type: task.object_type ?? '',
      object_id: task.object_id ?? '',
      object_url: task.object_url ?? '',
    });
    setEditModalOpen(true);
  }, []);

  const handleEditClose = useCallback(() => {
    setEditModalOpen(false);
    setEditingTaskId(null);
  }, []);

  const handleEditSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.title.trim() || !editingTaskId) {
      showToast('error', 'El título es obligatorio');
      return;
    }
    try {
      setEditLoading(true);
      await updateTask(editingTaskId, editForm);
      showToast('success', 'Tarea actualizada correctamente');
      setEditModalOpen(false);
      setEditingTaskId(null);
      tasksResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar tarea';
      showToast('error', msg);
    } finally {
      setEditLoading(false);
    }
  }, [editForm, editingTaskId, tasksResult, showToast]);

  const handleFilterChange = useCallback((filters: Partial<TaskFilterRequest>) => {
    setRequest((prev) => ({ ...prev, ...filters, page: 0 }));
  }, []);

  const handleFilterSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    tasksResult.run();
  }, [tasksResult]);

  const handleFilterClear = useCallback(() => {
    setRequest((prev) => ({
      ...prev,
      statuses: undefined,
      area_id: undefined,
      assignee_id: undefined,
      creator_id: undefined,
      due_date_from: undefined,
      due_date_to: undefined,
      completed_only: undefined,
      overdue_only: undefined,
      object_type: undefined,
      object_id: undefined,
      page: 0,
    }));
  }, []);

  // Handlers de paginación/ordenación
  const handleSort = useCallback((sort_by: string, sort_dir: 'asc' | 'desc') => {
    setRequest((prev) => ({ ...prev, sort_by, sort_dir, page: 0 }));
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setRequest((prev) => ({ ...prev, page }));
  }, []);

  const handlePageSizeChange = useCallback((size: number) => {
    setRequest((prev) => ({ ...prev, size, page: 0 }));
  }, []);

  // Confirmar eliminación
  const handleDeleteOpen = useCallback((task: TaskDto) => {
    setConfirmDeleteTask(task);
    setConfirmDialogOpen(true);
  }, []);

  const handleConfirmClose = useCallback(() => {
    setConfirmDialogOpen(false);
    setConfirmDeleteTask(null);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!confirmDeleteTask) return;
    try {
      await deleteTask(confirmDeleteTask.id);
      showToast('success', 'Tarea eliminada correctamente');
      tasksResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar tarea';
      showToast('error', msg);
    } finally {
      handleConfirmClose();
    }
  }, [confirmDeleteTask, tasksResult, showToast, handleConfirmClose]);

  // Cambiar estado de tarea (desde Kanban)
  const handleTaskStatusChange = useCallback(async (taskId: string, newStatus: string) => {
    try {
      await updateTaskStatus(taskId, { status: newStatus });
      showToast('success', 'Estado actualizado correctamente');
      tasksResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar estado';
      showToast('error', msg);
    }
  }, [tasksResult, showToast]);

  // Datos para tabla
  const tasks = tasksResult.data?.content ?? [];
  const totalPages = tasksResult.data?.totalPages ?? 0;
  const total = tasksResult.data?.totalElements ?? 0;

  // Columnas Kanban
  const kanbanColumns = useMemo(() => getDefaultKanbanColumns(), []);

  // Helper para determinar si la tarea vence hoy o está vencida
  const isOverdue = (dueDate: string | null) => {
    if (!dueDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    return due < today;
  };

  const isDueToday = (dueDate: string | null) => {
    if (!dueDate) return false;
    const today = new Date();
    const due = new Date(dueDate);
    return due.getFullYear() === today.getFullYear() &&
           due.getMonth() === today.getMonth() &&
           due.getDate() === today.getDate();
  };

  // Verificar si el usuario puede editar/eliminar esta tarea
  const canEditTask = (_task: TaskDto) => {
    // La lista ya está filtrada por permisos de vista (TAREAS_VER_TODAS/GRUPO/PROPIAS).
    // Si tiene TAREAS_EDITAR, puede editar cualquier tarea que vea.
    return canManageAll;
  };

  return (
    <div className="space-y-6">
      {/* Header con título y vista selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Tareas</h1>
          <p className="text-slate-500 mt-1">
            Gestión de tareas con vista tabla y tablero Kanban
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canCreate && (
            <button
              onClick={handleCreateOpen}
              className="btn-primary"
            >
              <svg className="w-4 h-4 inline-block mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Nueva Tarea
            </button>
          )}
          <div className="hidden sm:flex border border-slate-200 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('table')}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-gold-500 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <svg className="w-4 h-4 inline-block mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4h9m-9 4h9m-9-8h9M3 2l-1 2h16l-1-2z" />
              </svg>
              Tabla
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                viewMode === 'kanban'
                  ? 'bg-gold-500 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <svg className="w-4 h-4 inline-block mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
              </svg>
              Kanban
            </button>
          </div>
        </div>
      </div>

      {/* Barra de filtros */}
      <div className="card p-4">
        <form onSubmit={handleFilterSubmit} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Estado */}
            <div className="sm:w-40">
              <label htmlFor="filter-status" className="sr-only">Estado</label>
              <select
                id="filter-status"
                value={request.statuses?.[0] ?? ''}
                onChange={(e) => handleFilterChange({ statuses: e.target.value ? [e.target.value] : undefined })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
              >
                <option value="">Todos los estados</option>
                <option value="PENDING">Pendiente</option>
                <option value="IN_PROGRESS">En proceso</option>
                <option value="COMPLETED">Terminada</option>
              </select>
            </div>

            {/* Área */}
            <div className="sm:w-48">
              <label htmlFor="filter-area" className="sr-only">Área</label>
              <select
                id="filter-area"
                value={request.area_id ?? ''}
                onChange={(e) => handleFilterChange({ area_id: e.target.value || undefined })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
                disabled={!canSeeAll && !canSeeGroup}
              >
                <option value="">Todas las áreas</option>
                {areasResult.data?.map((area: AreaDto) => (
                  <option key={area.id} value={area.id}>{area.name}</option>
                ))}
              </select>
            </div>

            {/* Solo completadas */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="filter-completed"
                checked={request.completed_only ?? false}
                onChange={(e) => handleFilterChange({ completed_only: e.target.checked || undefined })}
                className="w-4 h-4 text-gold-500 border-slate-300 rounded focus:ring-gold-500"
              />
              <label htmlFor="filter-completed" className="text-sm text-slate-700 cursor-pointer">
                Solo completadas
              </label>
            </div>

            {/* Solo vencidas */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="filter-overdue"
                checked={request.overdue_only ?? false}
                onChange={(e) => handleFilterChange({ overdue_only: e.target.checked || undefined })}
                className="w-4 h-4 text-gold-500 border-slate-300 rounded focus:ring-gold-500"
              />
              <label htmlFor="filter-overdue" className="text-sm text-slate-700 cursor-pointer">
                Solo vencidas
              </label>
            </div>

            {/* Fecha desde */}
            <div className="sm:w-40">
              <label htmlFor="filter-date-from" className="sr-only">Fecha desde</label>
              <input
                type="date"
                id="filter-date-from"
                value={request.due_date_from ?? ''}
                onChange={(e) => handleFilterChange({ due_date_from: e.target.value || undefined })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
              />
            </div>

            {/* Fecha hasta */}
            <div className="sm:w-40">
              <label htmlFor="filter-date-to" className="sr-only">Fecha hasta</label>
              <input
                type="date"
                id="filter-date-to"
                value={request.due_date_to ?? ''}
                onChange={(e) => handleFilterChange({ due_date_to: e.target.value || undefined })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="btn-secondary"
                disabled={tasksResult.loading}
              >
                <svg className="w-4 h-4 inline-block mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Filtrar
              </button>
              <button
                type="button"
                onClick={handleFilterClear}
                className="btn-secondary text-slate-600 hover:text-slate-900"
                disabled={tasksResult.loading}
              >
                Limpiar
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Vista Tabla */}
      {viewMode === 'table' && (
        <div className="card overflow-hidden">
          {tasksResult.loading && !tasksResult.data ? (
            <div className="p-8 text-center">
              <div className="w-8 h-8 border-4 border-slate-200 border-t-gold-500 rounded-full animate-spin mx-auto mb-2" />
              <p className="text-slate-500">Cargando tareas...</p>
            </div>
          ) : tasksResult.error ? (
            <div className="p-8 text-center text-red-600">
              <p>Error al cargar tareas: {tasksResult.error.message}</p>
              <button onClick={() => tasksResult.run()} className="mt-2 text-gold-600 hover:underline">Reintentar</button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full" role="table">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider" scope="col">
                        <button
                          onClick={() => handleSort('title', request.sort_by === 'title' && request.sort_dir === 'asc' ? 'desc' : 'asc')}
                          className="flex items-center gap-1 hover:text-navy-900"
                        >
                          Título
                          {request.sort_by === 'title' && (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={request.sort_dir === 'asc' ? "M5 15l7-7 7 7" : "M19 9l-7 7-7-7"} />
                            </svg>
                          )}
                        </button>
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider" scope="col">Estado</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider" scope="col">Prioridad</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider" scope="col">Responsable</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider" scope="col">Área</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider" scope="col">Vence</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider" scope="col">Objeto</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider" scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tasks.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                          No se encontraron tareas
                        </td>
                      </tr>
                    ) : (
                      tasks.map((task) => (
                        <tr
                          key={task.id}
                          className={`hover:bg-slate-50 transition-colors ${isDueToday(task.due_date) ? 'bg-amber-50' : ''} ${isOverdue(task.due_date) && !isDueToday(task.due_date) ? 'bg-red-50' : ''}`}
                        >
                          <td className="px-4 py-3">
                            <div className="text-sm font-medium text-navy-900 truncate max-w-xs">{task.title}</div>
                            {task.description && (
                              <div className="text-xs text-slate-500 truncate max-w-xs mt-0.5">{task.description}</div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge label="" value={task.status} />
                          </td>
                          <td className="px-4 py-3">
                            {(() => {
                              const { label, colorClass } = getTaskPriorityInfo(task.priority);
                              return (
                                <span className={`inline-flex items-center justify-center w-8 h-8 rounded-md text-xs font-bold border ${colorClass}`}>
                                  {label}
                                </span>
                              );
                            })()}
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-sm text-slate-700">{task.assignee_name || '—'}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-sm text-slate-700">{task.area_name || '—'}</div>
                          </td>
                          <td className="px-4 py-3">
                            {(() => {
                              const dueDate = formatDueDate(task.due_date);
                              if (!dueDate) return <span className="text-slate-400">—</span>;
                              const overdue = isOverdue(task.due_date);
                              const dueToday = isDueToday(task.due_date);
                              return (
                                <div className={`text-sm font-medium ${dueToday ? 'text-amber-600' : overdue ? 'text-red-600' : 'text-slate-600'}`}>
                                  {dueDate}
                                  {dueToday && <span className="ml-1 px-1 py-0.5 text-[10px] bg-amber-100 text-amber-700 rounded">HOY</span>}
                                  {overdue && !dueToday && <span className="ml-1 px-1 py-0.5 text-[10px] bg-red-100 text-red-700 rounded">VENCIDA</span>}
                                </div>
                              );
                            })()}
                          </td>
                          <td className="px-4 py-3">
                            {task.object_type && task.object_id ? (
                              <div className="flex items-center gap-1 text-xs text-slate-500">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                </svg>
                                <span className="font-mono text-[10px] bg-slate-100 px-1 rounded">{task.object_type}:{task.object_id}</span>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-sm">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {task.object_url && (
                                <a
                                  href={task.object_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 text-slate-400 hover:text-gold-600 hover:bg-gold-50 rounded-lg transition-colors"
                                  aria-label={`Abrir objeto ${task.object_type}`}
                                >
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                  </svg>
                                </a>
                              )}
                              {canEditTask(task) && (
                                <>
                                  <select
                                    value={task.status}
                                    onChange={(e) => handleTaskStatusChange(task.id, e.target.value)}
                                    className="p-2 text-slate-400 hover:text-navy-900 hover:bg-slate-100 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
                                    aria-label={`Cambiar estado de ${task.title}`}
                                  >
                                    <option value="PENDING">Pendiente</option>
                                    <option value="IN_PROGRESS">En proceso</option>
                                    <option value="COMPLETED">Terminada</option>
                                  </select>
                                  <button
                                    onClick={() => handleEditOpen(task)}
                                    className="p-2 text-slate-400 hover:text-gold-600 hover:bg-gold-50 rounded-lg transition-colors"
                                    aria-label={`Editar ${task.title}`}
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5M11 5a2 2 0 012-2h5a2 2 0 012 2v5M11 5l9 9M11 5l-9 9" />
                                    </svg>
                                  </button>
                                  <button
                                    onClick={() => handleDeleteOpen(task)}
                                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                    aria-label={`Eliminar ${task.title}`}
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              <Pagination
                page={request.page ?? 0}
                totalPages={totalPages}
                total={total}
                pageSize={request.size ?? 10}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                loading={tasksResult.loading}
              />
            </>
          )}
        </div>
      )}

      {/* Vista Kanban */}
      {viewMode === 'kanban' && (
        <div className="card p-4">
          {tasksResult.loading && !tasksResult.data ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-slate-200 border-t-gold-500 rounded-full animate-spin" />
            </div>
          ) : tasksResult.error ? (
            <div className="text-center text-red-600 py-8">
              <p>Error al cargar tareas: {tasksResult.error.message}</p>
              <button onClick={() => tasksResult.run()} className="mt-2 text-gold-600 hover:underline">Reintentar</button>
            </div>
          ) : (
            <TaskKanban
              tasks={tasks}
              columns={kanbanColumns}
              onTaskStatusChange={handleTaskStatusChange}
              onTaskEdit={handleEditOpen}
            />
          )}
        </div>
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={confirmDialogOpen}
        onClose={handleConfirmClose}
        onConfirm={handleConfirmDelete}
        title="Eliminar tarea"
        message={
          <p>
            ¿Estás seguro de que quieres <strong>eliminar</strong> la tarea
            <strong>{confirmDeleteTask?.title}</strong>? Esta acción no se puede deshacer.
          </p>
        }
        confirmText="Eliminar"
        variant="danger"
        loading={tasksResult.loading}
      />
      
      {/* Create Task Modal */}
      <TaskModal
        open={createModalOpen}
        onClose={handleCreateClose}
        onSubmit={handleCreateSubmit}
        loading={createLoading}
        areas={areasResult.data ?? []}
        users={usersResult.data?.users ?? []}
        currentUserId={getCurrentUserId() ?? ''}
        initialForm={createForm}
        onFormChange={setCreateForm}
        mode="create"
      />

      {/* Edit Task Modal */}
      <TaskModal
        open={editModalOpen}
        onClose={handleEditClose}
        onSubmit={handleEditSubmit}
        loading={editLoading}
        areas={areasResult.data ?? []}
        users={usersResult.data?.users ?? []}
        currentUserId={getCurrentUserId() ?? ''}
        initialForm={editForm}
        onFormChange={setEditForm}
        mode="edit"
        taskTitle={tasksResult.data?.content?.find((t) => t.id === editingTaskId)?.title}
      />

      {/* Toasts */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-3 rounded-lg shadow-lg text-sm font-medium flex items-center gap-2 animate-slide-in ${
              toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
            }`}
            role="alert"
          >
            {toast.type === 'success' ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            )}
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  );
}