import { useState, useCallback, useMemo, useEffect } from 'react';
import { useAsync } from '../hooks/useAsync';
import { usePermissions } from '../hooks/usePermissions';
import { Permissions } from '../types/permissions';
import type { UserDto, UserListRequest, BulkActionRequest, CreateUserRequest, UpdateUserRequest, ChangePasswordRequest, RoleDto } from '../types/api';
import { getUsers, createUser, updateUser, changePassword, bulkActionUsers } from '../services/api';
import { getRoles, assignUserRole } from '../services/api';
import { me, type MeResponse } from '../services/auth';
import { UserTable } from '../components/UserTable';
import { UserFilterBar } from '../components/UserFilterBar';
import { UserModal } from '../components/UserModal';
import { ConfirmDialog } from '../components/ConfirmDialog';

/** Estado de la UI para notificaciones toast. */
interface Toast {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export function UsersPage() {
  // Request state para paginación, ordenación, filtros
  const [request, setRequest] = useState<UserListRequest>({
    page: 0,
    size: 10,
    sortBy: 'createdAt',
    sortDir: 'desc',
    filterEmail: undefined,
    filterName: undefined,
    filterEnabled: undefined,
  });

  // Selección múltiple
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  // Datos para edición/cambio password
  const [editingUser, setEditingUser] = useState<UserDto | null>(null);
  const [passwordUser, setPasswordUser] = useState<UserDto | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ type: 'lock' | 'unlock'; ids: string[] } | null>(null);

  // Rol seleccionado en modal crear (state local porque no hay usuario aún)
  const [createRoleId, setCreateRoleId] = useState<string | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Usuario actual para restringir bloqueo propio
  const [currentUser, setCurrentUser] = useState<MeResponse | null>(null);

  // Permisos del usuario actual
  const { hasPermission } = usePermissions();

  // Fetch usuarios
  const usersResult = useAsync(() => getUsers(request), true);

  // Fetch roles para el selector
  const rolesResult = useAsync(() => getRoles(), true);

  // Obtener perfil actual al montar
  useEffect(() => {
    me().then(setCurrentUser).catch(() => {});
  }, []);

  // Re-fetch automático cuando cambian los parámetros de request (página, tamaño, orden, filtros)
  useEffect(() => {
    usersResult.run();
  }, [request, usersResult.run]);

  const currentUserId = useMemo(() => {
    if (!currentUser || !usersResult.data) return null;
    return usersResult.data.users.find(u => u.email === currentUser.email)?.id ?? null;
  }, [currentUser, usersResult.data]);

  // Toast helpers
  const showToast = (type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  };

  // Handler para cambio de rol inline
  const handleRoleChange = useCallback(async (userId: string, roleId: string | null) => {
    try {
      await assignUserRole(userId, { roleId });
      showToast('success', roleId ? 'Rol asignado correctamente' : 'Rol removido correctamente');
      usersResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al cambiar rol';
      showToast('error', msg);
      usersResult.run(); // Recargar para mostrar el estado real
    }
  }, [usersResult]);

  // Handlers de filtros
  const handleFilterChange = useCallback((filters: Pick<UserListRequest, 'filterEmail' | 'filterName' | 'filterEnabled'>) => {
    setRequest((prev) => ({ ...prev, ...filters, page: 0 }));
  }, []);

  const handleFilterSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    usersResult.run();
  }, [usersResult]);

  const handleFilterClear = useCallback(() => {
    setRequest((prev) => ({
      ...prev,
      filterEmail: undefined,
      filterName: undefined,
      filterEnabled: undefined,
      page: 0,
    }));
  }, []);

  // Handlers de paginación/ordenación
  const handleSort = useCallback((sortBy: UserListRequest['sortBy'], sortDir: UserListRequest['sortDir']) => {
    setRequest((prev) => ({ ...prev, sortBy, sortDir, page: 0 }));
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setRequest((prev) => ({ ...prev, page }));
  }, []);

  const handlePageSizeChange = useCallback((size: number) => {
    setRequest((prev) => ({ ...prev, size, page: 0 }));
  }, []);

  // Selección
  const handleSelectionChange = useCallback((ids: string[]) => {
    setSelectedIds(ids.filter(id => id !== currentUserId));
  }, [currentUserId]);

  // Abrir modales
  const handleCreateOpen = useCallback(() => {
    setCreateRoleId(null);
    setCreateModalOpen(true);
  }, []);
  const handleCreateClose = useCallback(() => {
    setCreateModalOpen(false);
    setCreateRoleId(null);
  }, []);

  const setFormDataCreateRole = useCallback((roleId: string | null) => {
    setCreateRoleId(roleId);
  }, []);

  const handleEditOpen = useCallback((user: UserDto) => {
    setEditingUser(user);
    setEditModalOpen(true);
  }, []);
  const handleEditClose = useCallback(() => {
    setEditModalOpen(false);
    setEditingUser(null);
  }, []);

  const handlePasswordOpen = useCallback((user: UserDto) => {
    setPasswordUser(user);
    setPasswordModalOpen(true);
  }, []);
  const handlePasswordClose = useCallback(() => {
    setPasswordModalOpen(false);
    setPasswordUser(null);
  }, []);

  // Confirmación para bulk actions
  const handleBulkLock = () => {
    const idsToLock = selectedIds.filter((id) => id !== currentUserId);
    if (idsToLock.length === 0) {
      showToast('error', 'No puedes bloquear tu propio usuario');
      return;
    }
    if (idsToLock.length < selectedIds.length) {
      showToast('error', 'Se excluyó tu usuario de la selección (no puedes bloquearte a ti mismo)');
    }
    setConfirmAction({ type: 'lock', ids: idsToLock });
    setConfirmDialogOpen(true);
  };

  const handleBulkUnlock = () => {
    const idsToUnlock = selectedIds.filter((id) => id !== currentUserId);
    if (idsToUnlock.length === 0) {
      showToast('error', 'No puedes desbloquear tu propio usuario');
      return;
    }
    if (idsToUnlock.length < selectedIds.length) {
      showToast('error', 'Se excluyó tu usuario de la selección (no puedes desbloquearte a ti mismo)');
    }
    setConfirmAction({ type: 'unlock', ids: idsToUnlock });
    setConfirmDialogOpen(true);
  };

  const handleConfirmClose = () => {
    setConfirmDialogOpen(false);
    setConfirmAction(null);
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;

    try {
      const action: BulkActionRequest['action'] = confirmAction.type === 'lock' ? 'LOCK' : 'UNLOCK';
      await bulkActionUsers({ userIds: confirmAction.ids, action });
      showToast('success', `${confirmAction.type === 'lock' ? 'Bloqueados' : 'Desbloqueados'} ${confirmAction.ids.length} usuario(s)`);
      setSelectedIds([]);
      usersResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error en acción masiva';
      showToast('error', msg);
    } finally {
      handleConfirmClose();
    }
  };

  // Submit crear usuario
  const handleCreateSubmit = async (data: CreateUserRequest | UpdateUserRequest | ChangePasswordRequest) => {
    const createData = { ...(data as CreateUserRequest), roleId: createRoleId || undefined } as CreateUserRequest;
    try {
      const response = await createUser(createData);
      showToast('success', 'Usuario creado correctamente');
      handleCreateClose();
      usersResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al crear usuario';
      showToast('error', msg);
    }
  };

  // Submit editar usuario
  const handleEditSubmit = async (data: CreateUserRequest | UpdateUserRequest | ChangePasswordRequest) => {
    if (!editingUser) return;
    const updateData = data as UpdateUserRequest;
    try {
      await updateUser(editingUser.id, updateData);
      showToast('success', 'Usuario actualizado correctamente');
      handleEditClose();
      usersResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar usuario';
      showToast('error', msg);
    }
  };

  // Submit cambio contraseña (admin sobre otro usuario)
  const handlePasswordSubmit = async (data: CreateUserRequest | UpdateUserRequest | ChangePasswordRequest) => {
    if (!passwordUser) return;
    const changeData = data as ChangePasswordRequest;
    try {
      await changePassword(passwordUser.id, changeData);
      showToast('success', 'Contraseña cambiada correctamente');
      handlePasswordClose();
      usersResult.run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al cambiar contraseña';
      showToast('error', msg);
    }
  };

  // Render acciones por fila
  const renderActions = (user: UserDto) => (
    <div className="flex items-center justify-end gap-2">
      {hasPermission(Permissions.USUARIOS_EDITAR) && (
        <button
          onClick={() => handleEditOpen(user)}
          className="p-2 text-slate-400 hover:text-navy-900 hover:bg-slate-100 rounded-lg transition-colors"
          aria-label={`Editar ${user.email}`}
          disabled={usersResult.loading}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>
      )}
      {hasPermission(Permissions.USUARIOS_CAMBIAR_PASS) && (
        <button
          onClick={() => handlePasswordOpen(user)}
          className="p-2 text-slate-400 hover:text-navy-900 hover:bg-slate-100 rounded-lg transition-colors"
          aria-label={`Cambiar contraseña de ${user.email}`}
          disabled={usersResult.loading}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header con título y botón crear */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Usuarios</h1>
          <p className="text-slate-500 mt-1">Gestiona los usuarios del sistema</p>
        </div>
        {hasPermission(Permissions.USUARIOS_CREAR) && (
          <button onClick={handleCreateOpen} className="btn-primary" disabled={usersResult.loading}>
            <svg className="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Agregar usuario
          </button>
        )}
      </div>

      {/* Barra de filtros */}
      <UserFilterBar
        filters={{
          filterEmail: request.filterEmail,
          filterName: request.filterName,
          filterEnabled: request.filterEnabled,
        }}
        onChange={handleFilterChange}
        onSubmit={handleFilterSubmit}
        onClear={handleFilterClear}
        loading={usersResult.loading}
      />

      {/* Toolbar de acciones masivas */}
      {selectedIds.length > 0 && (
        <div className="card p-4 bg-gold-50 border-gold-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-sm text-gold-800 font-medium">
              {selectedIds.length} usuario(s) seleccionado(s)
            </span>
            <div className="flex gap-2">
              {hasPermission(Permissions.USUARIOS_BLOQUEAR) && (
                <button
                  onClick={handleBulkLock}
                  className="btn-secondary text-sm"
                  disabled={usersResult.loading}
                >
                  <svg className="w-4 h-4 inline-block mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Bloquear
                </button>
              )}
              {hasPermission(Permissions.USUARIOS_DESBLOQUEAR) && (
                <button
                  onClick={handleBulkUnlock}
                  className="btn-secondary text-sm"
                  disabled={usersResult.loading}
                >
                  <svg className="w-4 h-4 inline-block mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                  Desbloquear
                </button>
              )}
              <button
                onClick={() => setSelectedIds([])}
                className="btn-secondary text-sm text-slate-600 hover:text-slate-900"
              >
                Limpiar selección
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tabla de usuarios */}
      <UserTable
        users={usersResult.data?.users ?? []}
        request={request}
        totalPages={usersResult.data?.totalPages ?? 0}
        total={usersResult.data?.total ?? 0}
        selectedIds={selectedIds}
        currentUserId={currentUserId}
        loading={usersResult.loading}
        error={usersResult.error?.message ?? null}
        onSelectionChange={handleSelectionChange}
        onSort={handleSort}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
        renderActions={renderActions}
        roles={rolesResult.data ?? []}
        onRoleChange={handleRoleChange}
      />

      {/* Modals */}
      <UserModal
        open={createModalOpen}
        onClose={handleCreateClose}
        mode="create"
        title="Crear usuario"
        onSubmit={handleCreateSubmit}
        loading={usersResult.loading}
        roles={rolesResult.data ?? []}
        selectedRoleId={createRoleId}
        onRoleChange={setFormDataCreateRole}
      />

      <UserModal
        open={editModalOpen}
        onClose={handleEditClose}
        mode="edit"
        title="Editar usuario"
        initialData={useMemo(() => (editingUser ? { fullName: editingUser.fullName, enabled: editingUser.enabled, roleId: editingUser.roleId } : {}), [editingUser])}
        onSubmit={handleEditSubmit}
        loading={usersResult.loading}
        roles={rolesResult.data ?? []}
        selectedRoleId={editingUser?.roleId ?? null}
      />

      <UserModal
        open={passwordModalOpen}
        onClose={handlePasswordClose}
        mode="change-password"
        title="Cambiar contraseña"
        onSubmit={handlePasswordSubmit}
        loading={usersResult.loading}
        isSelfChange={false}
      />

      <ConfirmDialog
        open={confirmDialogOpen}
        onClose={handleConfirmClose}
        onConfirm={handleConfirmAction}
        title={confirmAction?.type === 'lock' ? 'Bloquear usuarios' : 'Desbloquear usuarios'}
        message={
          <p>
            ¿Estás seguro de que quieres{' '}
            <strong>{confirmAction?.type === 'lock' ? 'bloquear' : 'desbloquear'}</strong>{' '}
            {confirmAction?.ids.length} usuario(s)? Los usuarios bloqueados no podrán iniciar sesión.
          </p>
        }
        confirmText={confirmAction?.type === 'lock' ? 'Bloquear' : 'Desbloquear'}
        variant="danger"
        loading={usersResult.loading}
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