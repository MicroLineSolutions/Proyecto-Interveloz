import { useState, useCallback, useMemo, useEffect } from 'react';
import { useAsync } from '../hooks/useAsync';
import { usePermissions } from '../hooks/usePermissions';
import { Permissions } from '../types/permissions';
import type { AreaDto, CreateAreaRequest, UpdateAreaRequest } from '../types/api';
import { getAreas, createArea, updateArea, deleteArea, assignUserToArea } from '../services/api';
import { getUsers } from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';

/** Estado de la UI para notificaciones toast. */
interface Toast {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export function AreasPage() {
  // Request state para paginación, ordenación, filtros
  const [request, setRequest] = useState({
    page: 0,
    size: 10,
    sortBy: 'name',
    sortDir: 'asc' as 'asc' | 'desc',
    filterName: undefined as string | undefined,
    filterEnabled: undefined as boolean | undefined,
  });

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [assignUserModalOpen, setAssignUserModalOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  // Datos para edición/asignación
  const [editingArea, setEditingArea] = useState<AreaDto | null>(null);
  const [assignArea, setAssignArea] = useState<AreaDto | null>(null);
  const [confirmDeleteArea, setConfirmDeleteArea] = useState<AreaDto | null>(null);

  // Usuario seleccionado para asignar
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Permisos del usuario actual
  const { hasPermission } = usePermissions();

  // Fetch areas
  const areasResult = useAsync(() => getAreas(), true);

  // Fetch usuarios para el selector de asignación
  const usersResult = useAsync(() => getUsers({ page: 0, size: 100, sortBy: 'fullName', sortDir: 'asc', filterEmail: undefined, filterName: undefined, filterEnabled: true }), true);

  // Toast helpers
  const showToast = (type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  };

  // Handlers de filtros
  const handleFilterChange = useCallback((filters: Partial<Pick<typeof request, 'filterName' | 'filterEnabled'>>) => {
    setRequest((prev) => ({ ...prev, ...filters, page: 0 }));
  }, []);

  const handleFilterSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    areasResult.run();
  }, [areasResult]);

  const handleFilterClear = useCallback(() => {
    setRequest((prev) => ({
      ...prev,
      filterName: undefined,
      filterEnabled: undefined,
      page: 0,
    }));
  }, []);

  // Handlers de paginación/ordenación
  const handlePageChange = useCallback((page: number) => {
    setRequest((prev) => ({ ...prev, page }));
  }, []);

  // Abrir modales
  const handleCreateOpen = useCallback(() => {
    setCreateModalOpen(true);
  }, []);
  const handleCreateClose = useCallback(() => {
    setCreateModalOpen(false);
  }, []);

  const handleEditOpen = useCallback((area: AreaDto) => {
    setEditingArea(area);
    setEditModalOpen(true);
  }, []);
  const handleEditClose = useCallback(() => {
    setEditModalOpen(false);
    setEditingArea(null);
  }, []);

  const handleAssignOpen = useCallback((area: AreaDto) => {
    setAssignArea(area);
    setSelectedUserId(null);
    setAssignUserModalOpen(true);
  }, []);
  const handleAssignClose = useCallback(() => {
    setAssignUserModalOpen(false);
    setAssignArea(null);
    setSelectedUserId(null);
  }, []);

  // Confirmar eliminación
  const handleDeleteOpen = useCallback((area: AreaDto) => {
    setConfirmDeleteArea(area);
    setConfirmDialogOpen(true);
  }, []);
  const handleConfirmClose = useCallback(() => {
    setConfirmDialogOpen(false);
    setConfirmDeleteArea(null);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!confirmDeleteArea) return;
    try {
      await deleteArea(confirmDeleteArea.id);
      showToast('success', 'Área eliminada correctamente');
      areasResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar área';
      showToast('error', msg);
    } finally {
      handleConfirmClose();
    }
  }, [confirmDeleteArea, areasResult, showToast]);

  // Submit crear área
  const handleCreateSubmit = async (data: CreateAreaRequest) => {
    try {
      await createArea(data);
      showToast('success', 'Área creada correctamente');
      handleCreateClose();
      areasResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al crear área';
      showToast('error', msg);
    }
  };

  // Submit editar área
  const handleEditSubmit = async (data: UpdateAreaRequest) => {
    if (!editingArea) return;
    try {
      await updateArea(editingArea.id, data);
      showToast('success', 'Área actualizada correctamente');
      handleEditClose();
      areasResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar área';
      showToast('error', msg);
    }
  };

  // Submit asignar usuario a área
  const handleAssignSubmit = async () => {
    if (!assignArea || !selectedUserId) return;
    try {
      await assignUserToArea(assignArea.id, { userId: selectedUserId, areaId: assignArea.id });
      showToast('success', 'Usuario asignado al área correctamente');
      handleAssignClose();
      areasResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al asignar usuario';
      showToast('error', msg);
    }
  };

  // Filtrar y paginar areas en el frontend (la API devuelve todas)
  const filteredAreas = useMemo(() => {
    if (!areasResult.data) return [];
    let areas = areasResult.data;
    if (request.filterName) {
      areas = areas.filter(a => a.name.toLowerCase().includes(request.filterName!.toLowerCase()));
    }
    if (request.filterEnabled !== undefined) {
      areas = areas.filter(a => a.enabled === request.filterEnabled);
    }
    // Ordenar
    areas.sort((a, b) => {
      const aVal = a[request.sortBy as keyof AreaDto];
      const bVal = b[request.sortBy as keyof AreaDto];
      if (aVal === bVal) return 0;
      const cmp = aVal > bVal ? 1 : -1;
      return request.sortDir === 'asc' ? cmp : -cmp;
    });
    // Paginación
    const start = request.page * request.size;
    return areas.slice(start, start + request.size);
  }, [areasResult.data, request]);

  const totalPages = useMemo(() => {
    if (!areasResult.data) return 0;
    let areas = areasResult.data;
    if (request.filterName) {
      areas = areas.filter(a => a.name.toLowerCase().includes(request.filterName!.toLowerCase()));
    }
    if (request.filterEnabled !== undefined) {
      areas = areas.filter(a => a.enabled === request.filterEnabled);
    }
    return Math.ceil(areas.length / request.size);
  }, [areasResult.data, request]);

  const total = useMemo(() => {
    if (!areasResult.data) return 0;
    let areas = areasResult.data;
    if (request.filterName) {
      areas = areas.filter(a => a.name.toLowerCase().includes(request.filterName!.toLowerCase()));
    }
    if (request.filterEnabled !== undefined) {
      areas = areas.filter(a => a.enabled === request.filterEnabled);
    }
    return areas.length;
  }, [areasResult.data, request]);

  return (
    <div className="space-y-6">
      {/* Header con título y botón crear */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Áreas</h1>
          <p className="text-slate-500 mt-1">Gestiona las áreas y asignaciones de usuarios</p>
        </div>
        {hasPermission(Permissions.AREAS_GESTIONAR) && (
          <button onClick={handleCreateOpen} className="btn-primary" disabled={areasResult.loading}>
            <svg className="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Agregar área
          </button>
        )}
      </div>

      {/* Barra de filtros */}
      <div className="card p-4">
        <form onSubmit={handleFilterSubmit} className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label htmlFor="filter-name" className="sr-only">Filtrar por nombre</label>
            <input
              id="filter-name"
              type="text"
              placeholder="Filtrar por nombre..."
              value={request.filterName ?? ''}
              onChange={(e) => handleFilterChange({ filterName: e.target.value || undefined })}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
            />
          </div>
          <div className="sm:w-48">
            <label htmlFor="filter-enabled" className="sr-only">Filtrar por estado</label>
            <select
              id="filter-enabled"
              value={request.filterEnabled !== undefined ? String(request.filterEnabled) : ''}
              onChange={(e) => handleFilterChange({ filterEnabled: e.target.value === '' ? undefined : e.target.value === 'true' })}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
            >
              <option value="">Todos los estados</option>
              <option value="true">Activas</option>
              <option value="false">Inactivas</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="btn-secondary"
              disabled={areasResult.loading}
            >
              <svg className="w-4 h-4 inline-block mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              Buscar
            </button>
            <button
              type="button"
              onClick={handleFilterClear}
              className="btn-secondary text-slate-600 hover:text-slate-900"
              disabled={areasResult.loading}
            >
              Limpiar
            </button>
          </div>
        </form>
      </div>

      {/* Tabla de áreas */}
      <div className="card overflow-hidden">
        {areasResult.loading && !areasResult.data ? (
          <div className="p-8 text-center">
            <div className="w-8 h-8 border-4 border-slate-200 border-t-gold-500 rounded-full animate-spin mx-auto mb-2" />
            <p className="text-slate-500">Cargando áreas...</p>
          </div>
        ) : areasResult.error ? (
          <div className="p-8 text-center text-red-600">
            <p>Error al cargar áreas: {areasResult.error.message}</p>
            <button onClick={() => areasResult.run()} className="mt-2 text-gold-600 hover:underline">Reintentar</button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full" role="table">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider" scope="col">Nombre</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider" scope="col">Descripción</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider" scope="col">Estado</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider" scope="col">Usuarios asignados</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider" scope="col">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAreas.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        No se encontraron áreas
                      </td>
                    </tr>
                  ) : (
                    filteredAreas.map((area) => (
                      <tr key={area.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="text-sm font-medium text-navy-900">{area.name}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm text-slate-600 truncate max-w-xs">{area.description || '—'}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            area.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {area.enabled ? 'Activa' : 'Inactiva'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleAssignOpen(area)}
                            className="text-sm text-gold-600 hover:text-gold-700 hover:underline font-medium"
                            disabled={areasResult.loading}
                          >
                            Asignar usuarios
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {hasPermission(Permissions.AREAS_LEER) && (
                              <button
                                onClick={() => handleEditOpen(area)}
                                className="p-2 text-slate-400 hover:text-navy-900 hover:bg-slate-100 rounded-lg transition-colors"
                                aria-label={`Editar ${area.name}`}
                                disabled={areasResult.loading}
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                            )}
                            {hasPermission(Permissions.AREAS_GESTIONAR) && (
                              <button
                                onClick={() => handleDeleteOpen(area)}
                                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                aria-label={`Eliminar ${area.name}`}
                                disabled={areasResult.loading}
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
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
            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between">
                <div className="text-sm text-slate-600">
                  Mostrando {Math.min(request.page * request.size + 1, total)} - {Math.min((request.page + 1) * request.size, total)} de {total}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handlePageChange(request.page - 1)}
                    disabled={request.page === 0 || areasResult.loading}
                    className="btn-secondary text-sm"
                  >
                    Anterior
                  </button>
                  <button
                    onClick={() => handlePageChange(request.page + 1)}
                    disabled={request.page >= totalPages - 1 || areasResult.loading}
                    className="btn-secondary text-sm"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modals */}
      <AreaModal
        open={createModalOpen}
        onClose={handleCreateClose}
        mode="create"
        title="Crear área"
        onSubmit={handleCreateSubmit}
        loading={areasResult.loading}
      />

      <AreaModal
        open={editModalOpen}
        onClose={handleEditClose}
        mode="edit"
        title="Editar área"
        initialData={editingArea}
        onSubmit={handleEditSubmit}
        loading={areasResult.loading}
      />

      <AssignUserModal
        open={assignUserModalOpen}
        onClose={handleAssignClose}
        area={assignArea}
        users={usersResult.data?.users ?? []}
        selectedUserId={selectedUserId}
        onUserChange={setSelectedUserId}
        onSubmit={handleAssignSubmit}
        loading={areasResult.loading || usersResult.loading}
      />

      <ConfirmDialog
        open={confirmDialogOpen}
        onClose={handleConfirmClose}
        onConfirm={handleConfirmDelete}
        title="Eliminar área"
        message={
          <p>
            ¿Estás seguro de que quieres <strong>eliminar</strong> el área
            <strong>{confirmDeleteArea?.name}</strong>? Esta acción también eliminará todas las asignaciones de usuarios a esta área y no se puede deshacer.
          </p>
        }
        confirmText="Eliminar"
        variant="danger"
        loading={areasResult.loading}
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

/** Modal para crear/editar área */
interface AreaModalProps {
  open: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  title: string;
  initialData?: AreaDto | null;
  onSubmit: (data: CreateAreaRequest | UpdateAreaRequest) => void;
  loading: boolean;
}

function AreaModal({ open, onClose, mode, title, initialData, onSubmit, loading }: AreaModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    if (open && initialData) {
      setName(initialData.name);
      setDescription(initialData.description || '');
      setEnabled(initialData.enabled);
    } else if (open && mode === 'create') {
      setName('');
      setDescription('');
      setEnabled(true);
    }
  }, [open, initialData, mode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'create') {
      onSubmit({ name, description });
    } else {
      onSubmit({ name, description, enabled });
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-navy-900">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600" aria-label="Cerrar">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="area-name" className="block text-sm font-medium text-navy-900 mb-1">Nombre *</label>
            <input
              id="area-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
              required
              maxLength={100}
            />
          </div>
          <div>
            <label htmlFor="area-description" className="block text-sm font-medium text-navy-900 mb-1">Descripción</label>
            <textarea
              id="area-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
              maxLength={255}
              rows={3}
            />
          </div>
          {mode === 'edit' && (
            <div className="flex items-center gap-2">
              <input
                id="area-enabled"
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="w-4 h-4 text-gold-500 border-slate-300 rounded focus:ring-gold-500"
              />
              <label htmlFor="area-enabled" className="text-sm text-slate-700">Área activa</label>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary" disabled={loading}>Cancelar</button>
            <button type="submit" className="btn-primary" disabled={loading || !name.trim()}>
              {mode === 'create' ? 'Crear' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Modal para asignar usuario a área */
interface AssignUserModalProps {
  open: boolean;
  onClose: () => void;
  area: AreaDto | null;
  users: { id: string; email: string; fullName: string }[];
  selectedUserId: string | null;
  onUserChange: (userId: string | null) => void;
  onSubmit: () => void;
  loading: boolean;
}

function AssignUserModal({ open, onClose, area, users, selectedUserId, onUserChange, onSubmit, loading }: AssignUserModalProps) {
  if (!open || !area) return null;

  const availableUsers = users.filter(_u => true); // En una implementación real, filtrar los ya asignados

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-navy-900">Asignar usuario a {area.name}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600" aria-label="Cerrar">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label htmlFor="assign-user" className="block text-sm font-medium text-navy-900 mb-1">Usuario *</label>
            <select
              id="assign-user"
              value={selectedUserId ?? ''}
              onChange={(e) => onUserChange(e.target.value || null)}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
              required
            >
              <option value="">Seleccionar usuario...</option>
              {availableUsers.map((user) => (
                <option key={user.id} value={user.id}>{user.fullName} ({user.email})</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary" disabled={loading}>Cancelar</button>
            <button type="button" onClick={onSubmit} className="btn-primary" disabled={loading || !selectedUserId}>Asignar</button>
          </div>
        </div>
      </div>
    </div>
  );
}