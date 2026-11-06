import { useState, useCallback, useMemo, useEffect } from 'react';
import { useAsync } from '../hooks/useAsync';
import { usePermissions } from '../hooks/usePermissions';
import { Permissions } from '../types/permissions';
import type { RoleDto, PermissionDto, CreateRoleRequest, UpdateRoleRequest, AssignPermissionsRequest } from '../types/api';
import { getRoles, getRole, createRole, updateRole, deleteRole, getRolePermissions, assignRolePermissions, getPermissionsByScreen } from '../services/api';
import { ConfirmDialog } from '../components/ConfirmDialog';

/** Estado de la UI para notificaciones toast. */
interface Toast {
  id: number;
  type: 'success' | 'error';
  message: string;
}

/** Permisos agrupados por pantalla para el modal de permisos */
interface PermissionsByScreen {
  [screen: string]: PermissionDto[];
}

export function RolesPage() {
  // Request state para paginación, ordenación, filtros
  const [request, setRequest] = useState<{
    page: number;
    size: number;
    sortBy: string;
    sortDir: 'asc' | 'desc';
    filterName: string;
  }>({
    page: 0,
    size: 10,
    sortBy: 'name',
    sortDir: 'asc',
    filterName: '',
  });

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [permissionsModalOpen, setPermissionsModalOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  // Datos para edición/permisos
  const [editingRole, setEditingRole] = useState<RoleDto | null>(null);
  const [permissionsRole, setPermissionsRole] = useState<RoleDto | null>(null);
  const [confirmRole, setConfirmRole] = useState<RoleDto | null>(null);

  // Permisos seleccionados en el modal de permisos
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<string[]>([]);

  // Permisos agrupados por pantalla (catálogo)
  const permissionsByScreenResult = useAsync(() => getPermissionsByScreen(), true);

  // Fetch roles
  const rolesResult = useAsync(() => getRoles(), true);

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Permisos del usuario actual
  const { hasPermission } = usePermissions();

  // Toast helpers
  const showToast = (type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  };

  // Cargar permisos del rol cuando se abre el modal de permisos
  useEffect(() => {
    if (permissionsModalOpen && permissionsRole) {
      getRolePermissions(permissionsRole.id).then((perms) => {
        setSelectedPermissionIds(perms.map(p => p.id));
      }).catch(() => setSelectedPermissionIds([]));
    }
  }, [permissionsModalOpen, permissionsRole]);

  // Handlers de filtros
  const handleFilterChange = useCallback((filters: { filterName?: string }) => {
    setRequest((prev) => ({ ...prev, ...filters, page: 0 }));
  }, []);

  const handleFilterSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    rolesResult.run();
  }, [rolesResult]);

  const handleFilterClear = useCallback(() => {
    setRequest((prev) => ({ ...prev, filterName: '', page: 0 }));
  }, []);

  // Handlers de paginación/ordenación
  const handleSort = useCallback((sortBy: string, sortDir: 'asc' | 'desc') => {
    setRequest((prev) => ({ ...prev, sortBy, sortDir, page: 0 }));
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setRequest((prev) => ({ ...prev, page }));
  }, []);

  const handlePageSizeChange = useCallback((size: number) => {
    setRequest((prev) => ({ ...prev, size, page: 0 }));
  }, []);

  // Abrir modales
  const handleCreateOpen = useCallback(() => {
    setCreateModalOpen(true);
  }, []);

  const handleCreateClose = useCallback(() => {
    setCreateModalOpen(false);
  }, []);

  const handleEditOpen = useCallback((role: RoleDto) => {
    setEditingRole(role);
    setEditModalOpen(true);
  }, []);

  const handleEditClose = useCallback(() => {
    setEditModalOpen(false);
    setEditingRole(null);
  }, []);

  const handlePermissionsOpen = useCallback((role: RoleDto) => {
    setPermissionsRole(role);
    setPermissionsModalOpen(true);
  }, []);

  const handlePermissionsClose = useCallback(() => {
    setPermissionsModalOpen(false);
    setPermissionsRole(null);
    setSelectedPermissionIds([]);
  }, []);

  const handleDeleteOpen = useCallback((role: RoleDto) => {
    setConfirmRole(role);
    setConfirmDialogOpen(true);
  }, []);

  const handleConfirmClose = useCallback(() => {
    setConfirmDialogOpen(false);
    setConfirmRole(null);
  }, []);

  // Submit crear rol
  const handleCreateSubmit = async (data: CreateRoleRequest) => {
    try {
      await createRole(data);
      showToast('success', 'Rol creado correctamente');
      handleCreateClose();
      rolesResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al crear rol';
      showToast('error', msg);
    }
  };

  // Submit editar rol
  const handleEditSubmit = async (data: UpdateRoleRequest) => {
    if (!editingRole) return;
    try {
      await updateRole(editingRole.id, data);
      showToast('success', 'Rol actualizado correctamente');
      handleEditClose();
      rolesResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar rol';
      showToast('error', msg);
    }
  };

  // Submit asignar permisos
  const handlePermissionsSubmit = async () => {
    if (!permissionsRole) return;
    try {
      await assignRolePermissions(permissionsRole.id, { permissionIds: selectedPermissionIds });
      showToast('success', 'Permisos actualizados correctamente');
      handlePermissionsClose();
      rolesResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al asignar permisos';
      showToast('error', msg);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmRole) return;
    try {
      await deleteRole(confirmRole.id);
      showToast('success', 'Rol eliminado correctamente');
      handleConfirmClose();
      rolesResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar rol';
      showToast('error', msg);
    }
  };

  // Toggle permiso individual
  const togglePermission = (permissionId: string) => {
    setSelectedPermissionIds((prev) =>
      prev.includes(permissionId)
        ? prev.filter((id) => id !== permissionId)
        : [...prev, permissionId]
    );
  };

  // Toggle todos los permisos de una pantalla
  const toggleScreenPermissions = (screen: string, permissions: PermissionDto[]) => {
    const allSelected = permissions.every((p) => selectedPermissionIds.includes(p.id));
    if (allSelected) {
      setSelectedPermissionIds((prev) => prev.filter((id) => !permissions.some((p) => p.id === id)));
    } else {
      setSelectedPermissionIds((prev) => [...prev, ...permissions.map((p) => p.id)]);
    }
  };

  // Render acciones por fila
  const renderActions = (role: RoleDto) => (
    <div className="flex items-center justify-end gap-2">
      {hasPermission(Permissions.ROLES_ASIGNAR_PERMISOS) && (
        <button
          onClick={() => handlePermissionsOpen(role)}
          className="p-2 text-slate-400 hover:text-navy-900 hover:bg-slate-100 rounded-lg transition-colors"
          aria-label={`Gestionar permisos de ${role.name}`}
          disabled={rolesResult.loading}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </button>
      )}
      {hasPermission(Permissions.ROLES_EDITAR) && (
        <button
          onClick={() => handleEditOpen(role)}
          className="p-2 text-slate-400 hover:text-navy-900 hover:bg-slate-100 rounded-lg transition-colors"
          aria-label={`Editar ${role.name}`}
          disabled={rolesResult.loading}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>
      )}
      {hasPermission(Permissions.ROLES_ELIMINAR) && (
        <button
          onClick={() => handleDeleteOpen(role)}
          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          aria-label={`Eliminar ${role.name}`}
          disabled={rolesResult.loading}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      )}
    </div>
  );

  // Formatear permisos para mostrar en tabla
  const formatPermissions = (permissions: PermissionDto[]) => {
    if (permissions.length === 0) return '—';
    const accion = permissions.find(p => p.action === 'ACCESO');
    const otras = permissions.filter(p => p.action !== 'ACCESO');
    return (
      <span className="text-sm text-slate-600" title={permissions.map(p => `${p.screen}: ${p.action}`).join(', ')}>
        {accion ? <span className="font-medium text-emerald-600">✓ Acceso</span> : <span className="text-red-500">Sin acceso</span>}
        {otras.length > 0 && <span className="ml-2 text-slate-400">+{otras.length} acciones</span>}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header con título y botón crear */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Roles y Permisos</h1>
          <p className="text-slate-500 mt-1">Define roles y asigna permisos granulares por pantalla y acción</p>
        </div>
        {hasPermission(Permissions.ROLES_CREAR) && (
          <button onClick={handleCreateOpen} className="btn-primary" disabled={rolesResult.loading}>
            <svg className="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Crear rol
          </button>
        )}
      </div>

      {/* Barra de filtros */}
      <div className="card p-4">
        <form onSubmit={handleFilterSubmit} className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label htmlFor="filterName" className="block text-sm font-medium text-slate-700 mb-1">Filtrar por nombre</label>
            <input
              id="filterName"
              type="text"
              value={request.filterName}
              onChange={(e) => handleFilterChange({ filterName: e.target.value })}
              placeholder="Buscar rol..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent outline-none"
            />
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn-primary" disabled={rolesResult.loading}>
              <svg className="w-4 h-4 inline-block mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              Filtrar
            </button>
            <button type="button" onClick={handleFilterClear} className="btn-secondary">
              Limpiar
            </button>
          </div>
        </form>
      </div>

      {/* Tabla de roles */}
      <div className="card overflow-hidden">
        {rolesResult.loading && rolesResult.data?.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold-500" />
          </div>
        ) : rolesResult.data && rolesResult.data.length === 0 ? (
          <div className="py-12 text-center">
            <svg className="w-12 h-12 mx-auto text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <p className="mt-3 text-slate-500">No hay roles definidos</p>
            <p className="text-sm text-slate-400 mt-1">Crea tu primer rol para empezar a asignar permisos</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full" role="grid">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Nombre
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Descripción
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Permisos
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rolesResult.data?.map((role) => (
                    <tr key={role.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <span className="font-medium text-navy-900">{role.name}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-xs truncate block">
                        {role.description || '—'}
                      </td>
                      <td className="px-4 py-3">
                        {formatPermissions(role.permissions || [])}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {renderActions(role)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginación (simple, ya que getRoles no pagina en backend aún) */}
            <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between">
              <span className="text-sm text-slate-500">
                {rolesResult.data?.length ?? 0} rol(es) total
              </span>
            </div>
          </>
        )}
      </div>

      {/* Modal Crear Rol */}
      <RoleModal
        open={createModalOpen}
        onClose={handleCreateClose}
        title="Crear rol"
        onSubmit={handleCreateSubmit}
        loading={rolesResult.loading}
      />

      {/* Modal Editar Rol */}
      {editingRole && (
        <RoleModal
          open={editModalOpen}
          onClose={handleEditClose}
          title="Editar rol"
          initialData={{ name: editingRole.name, description: editingRole.description || '' }}
          onSubmit={handleEditSubmit}
          loading={rolesResult.loading}
        />
      )}

      {/* Modal Gestionar Permisos */}
      {permissionsRole && permissionsByScreenResult.data && (
        <PermissionsModal
          open={permissionsModalOpen}
          onClose={handlePermissionsClose}
          onSubmit={handlePermissionsSubmit}
          roleName={permissionsRole.name}
          permissionsByScreen={permissionsByScreenResult.data}
          selectedPermissionIds={selectedPermissionIds}
          onTogglePermission={togglePermission}
          onToggleScreenPermissions={toggleScreenPermissions}
          loading={rolesResult.loading}
        />
      )}

      {/* Confirm Dialog Eliminar */}
      <ConfirmDialog
        open={confirmDialogOpen}
        onClose={handleConfirmClose}
        onConfirm={handleConfirmDelete}
        title="Eliminar rol"
        message={
          <p>
            ¿Estás seguro de que quieres eliminar el rol <strong>{confirmRole?.name}</strong>?
            Esta acción no se puede deshacer. Solo se puede eliminar si no tiene usuarios asignados.
          </p>
        }
        confirmText="Eliminar"
        variant="danger"
        loading={rolesResult.loading}
      />

      {/* Toasts */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-3 rounded-lg shadow-lg text-sm font-medium flex items-center gap-2 animate-slide-in ${
              toast.type === 'success'
                ? 'bg-emerald-600 text-white'
                : 'bg-red-600 text-white'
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

/** Modal simple para crear/editar rol (nombre + descripción) */
interface RoleModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  initialData?: { name: string; description: string };
  onSubmit: (data: CreateRoleRequest | UpdateRoleRequest) => void;
  loading: boolean;
}

function RoleModal({ open, onClose, title, initialData, onSubmit, loading }: RoleModalProps) {
  const [name, setName] = useState(initialData?.name || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [errors, setErrors] = useState<{ name?: string; description?: string }>({});

  useEffect(() => {
    if (open) {
      setName(initialData?.name || '');
      setDescription(initialData?.description || '');
      setErrors({});
    }
  }, [open, initialData]);

  const validate = () => {
    const newErrors: { name?: string; description?: string } = {};
    if (!name.trim()) newErrors.name = 'El nombre es obligatorio';
    if (name.trim().length > 100) newErrors.name = 'Máximo 100 caracteres';
    if (description.length > 500) newErrors.description = 'Máximo 500 caracteres';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit({ name: name.trim(), description: description.trim() });
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="role-modal-title">
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="fixed inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
        <div className="relative bg-white rounded-xl shadow-xl max-w-md w-full">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 id="role-modal-title" className="text-lg font-semibold text-navy-900">{title}</h2>
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors" aria-label="Cerrar">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label htmlFor="roleName" className="block text-sm font-medium text-slate-700 mb-1">Nombre *</label>
              <input
                id="roleName"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: SUPER_ADMIN, OPERADOR_USUARIOS"
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent outline-none ${
                  errors.name ? 'border-red-500' : 'border-slate-300'
                }`}
                disabled={loading}
                maxLength={100}
              />
              {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="roleDescription" className="block text-sm font-medium text-slate-700 mb-1">Descripción</label>
              <textarea
                id="roleDescription"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descripción del rol y su propósito"
                rows={3}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent outline-none ${
                  errors.description ? 'border-red-500' : 'border-slate-300'
                }`}
                disabled={loading}
                maxLength={500}
              />
              {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <button type="button" onClick={onClose} className="btn-secondary" disabled={loading}>
                Cancelar
              </button>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/** Modal para gestionar permisos de un rol (árbol por pantalla) */
interface PermissionsModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: () => void;
  roleName: string;
  permissionsByScreen: PermissionsByScreen;
  selectedPermissionIds: string[];
  onTogglePermission: (permissionId: string) => void;
  onToggleScreenPermissions: (screen: string, permissions: PermissionDto[]) => void;
  loading: boolean;
}

function PermissionsModal({ open, onClose, onSubmit, roleName, permissionsByScreen, selectedPermissionIds, onTogglePermission, onToggleScreenPermissions, loading }: PermissionsModalProps) {
  const screenOrder = ['USUARIOS', 'ROLES', 'TAREAS', 'CUENTA', 'SISTEMA', 'BASE_DATOS', 'API', 'DASHBOARD'];

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="permissions-modal-title">
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="fixed inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
        <div className="relative bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[85vh] flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10 rounded-t-xl">
            <h2 id="permissions-modal-title" className="text-lg font-semibold text-navy-900">Permisos: {roleName}</h2>
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors" aria-label="Cerrar">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="p-6 overflow-y-auto flex-1 space-y-6">
            <p className="text-sm text-slate-600">
              Marca los permisos para este rol. <strong>Acceso</strong> controla visibilidad del menú y entrada a la pantalla.
              Las acciones granulares habilitan botones y endpoints dentro de la pantalla.
            </p>

            {screenOrder.map((screen) => {
              const permissions = permissionsByScreen[screen];
              if (!permissions || permissions.length === 0) return null;

              const acceso = permissions.find(p => p.action === 'ACCESO');
              const acciones = permissions.filter(p => p.action !== 'ACCESO');
              const allSelected = permissions.every(p => selectedPermissionIds.includes(p.id));
              const someSelected = permissions.some(p => selectedPermissionIds.includes(p.id));

              return (
                <div key={screen} className="border border-slate-200 rounded-lg overflow-hidden">
                  {/* Header de pantalla con checkbox ACCESO */}
                  {acceso && (
                    <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center gap-3">
                      <input
                        type="checkbox"
                        id={`screen-${screen}`}
                        checked={selectedPermissionIds.includes(acceso.id)}
                        onChange={() => onTogglePermission(acceso.id)}
                        className="w-4 h-4 text-gold-500 border-slate-300 rounded focus:ring-gold-500 cursor-pointer"
                        disabled={loading}
                      />
                      <label htmlFor={`screen-${screen}`} className="font-medium text-navy-900 flex-1 cursor-pointer">
                        {screen}
                      </label>
                      {acciones.length > 0 && (
                        <span className="text-xs text-slate-500 px-2 py-1 bg-slate-100 rounded">
                          {acciones.length} acción(es)
                        </span>
                      )}
                    </div>
                  )}

                  {/* Acciones granulares */}
                  {acciones.length > 0 && (
                    <div className="p-4 space-y-2 bg-white">
                      {acciones.map((perm) => (
                        <label key={perm.id} className="flex items-center gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            id={`perm-${perm.id}`}
                            checked={selectedPermissionIds.includes(perm.id)}
                            onChange={() => onTogglePermission(perm.id)}
                            className="w-4 h-4 text-gold-500 border-slate-300 rounded focus:ring-gold-500"
                            disabled={loading}
                          />
                          <span className="text-sm text-slate-700 flex-1">
                            {perm.action}
                          </span>
                          <span className="text-xs text-slate-400 max-w-xs truncate block">
                            {perm.description}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Resumen de seleccionados */}
            <div className="bg-gold-50 border border-gold-200 rounded-lg p-4">
              <p className="text-sm font-medium text-gold-800">
                {selectedPermissionIds.length} permiso(s) seleccionado(s)
              </p>
            </div>
          </div>
          <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3 bg-slate-50 rounded-b-xl">
            <button onClick={onClose} className="btn-secondary" disabled={loading}>
              Cancelar
            </button>
            <button onClick={onSubmit} className="btn-primary" disabled={loading}>
              {loading ? 'Guardando...' : 'Guardar permisos'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}