import type { ReactNode, ChangeEvent } from 'react';
import type { UserDto, UserListRequest, RoleDto } from '../types/api';
import { StatusBadge } from './StatusBadge';
import { Pagination } from './Pagination';

interface UserTableProps {
  /** Lista de usuarios a mostrar. */
  users: UserDto[];
  /** Parámetros de paginación/ordenación actuales. */
  request: UserListRequest;
  /** Total de páginas. */
  totalPages: number;
  /** Total de elementos. */
  total: number;
  /** IDs seleccionados. */
  selectedIds: string[];
  /** ID del usuario actual (para restringir acciones sobre sí mismo). */
  currentUserId?: string | null;
  /** Indica si hay una petición en curso. */
  loading?: boolean;
  /** Error opcional. */
  error?: string | null;
  /** Callback al cambiar selección (checkbox individual o header). */
  onSelectionChange: (ids: string[]) => void;
  /** Callback al cambiar ordenación (click en cabecera). */
  onSort: (sortBy: UserListRequest['sortBy'], sortDir: UserListRequest['sortDir']) => void;
  /** Callback al cambiar página. */
  onPageChange: (page: number) => void;
  /** Callback al cambiar tamaño de página. */
  onPageSizeChange: (size: number) => void;
  /** Render prop para acciones por fila. */
  renderActions?: (user: UserDto) => ReactNode;
  /** Roles disponibles para el selector inline. */
  roles?: RoleDto[];
  /** Callback al cambiar rol de un usuario. */
  onRoleChange?: (userId: string, roleId: string | null) => void;
}

type SortableField = 'email' | 'fullName' | 'enabled' | 'createdAt';

function getSortIcon(field: SortableField, request: UserListRequest): ReactNode {
  if (request.sortBy !== field) {
    return (
      <svg className="w-4 h-4 text-slate-300 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" />
      </svg>
    );
  }
  return request.sortDir === 'asc' ? (
    <svg className="w-4 h-4 text-gold-500 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
    </svg>
  ) : (
    <svg className="w-4 h-4 text-gold-500 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  );
}

function SortableHeader({
  field,
  label,
  request,
  onSort,
}: {
  field: SortableField;
  label: string;
  request: UserListRequest;
  onSort: (sortBy: SortableField, sortDir: 'asc' | 'desc') => void;
}) {
  const isActive = request.sortBy === field;
  const nextDir = isActive && request.sortDir === 'asc' ? 'desc' : 'asc';

  return (
    <th
      scope="col"
      className={`px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider cursor-pointer select-none hover:bg-slate-50 transition-colors ${isActive ? 'bg-slate-50' : ''}`}
      onClick={() => onSort(field, nextDir)}
      style={{ userSelect: 'none' }}
    >
      <div className="flex items-center gap-1">
        {label}
        {getSortIcon(field, request)}
      </div>
    </th>
  );
}

/** Tabla de usuarios con selección, ordenación y paginación server-side. */
export function UserTable({
  users,
  request,
  totalPages,
  total,
  selectedIds,
  currentUserId,
  loading = false,
  error = null,
  onSelectionChange,
  onSort,
  onPageChange,
  onPageSizeChange,
  renderActions,
  roles,
  onRoleChange,
}: UserTableProps) {
  const selectableUsers = users.filter((u) => u.id !== currentUserId);
  const allSelected = selectableUsers.length > 0 && selectableUsers.every((u) => selectedIds.includes(u.id));

  const handleSelectAll = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      onSelectionChange(selectableUsers.map((u) => u.id));
    } else {
      onSelectionChange([]);
    }
  };

  const handleSelectOne = (id: string, e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      onSelectionChange([...selectedIds, id]);
    } else {
      onSelectionChange(selectedIds.filter((i) => i !== id));
    }
  };

  if (loading) {
    return (
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full" role="grid">
            <thead>
              <tr className="border-b border-slate-200">
                <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider w-12" />
                <SortableHeader field="email" label="Email" request={request} onSort={onSort} />
                <SortableHeader field="fullName" label="Nombre" request={request} onSort={onSort} />
                <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Rol
                </th>
                <SortableHeader field="enabled" label="Estado" request={request} onSort={onSort} />
                <SortableHeader field="createdAt" label="Creado" request={request} onSort={onSort} />
                <th scope="col" className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...Array(5)].map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-4 py-4"><div className="h-4 w-4 bg-slate-200 rounded" /></td>
                  <td className="px-4 py-4"><div className="h-4 w-48 bg-slate-200 rounded" /></td>
                  <td className="px-4 py-4"><div className="h-4 w-36 bg-slate-200 rounded" /></td>
                  <td className="px-4 py-4"><div className="h-4 w-36 bg-slate-200 rounded" /></td>
                  <td className="px-4 py-4"><div className="h-4 w-20 bg-slate-200 rounded" /></td>
                  <td className="px-4 py-4"><div className="h-4 w-28 bg-slate-200 rounded" /></td>
                  <td className="px-4 py-4 text-right"><div className="h-4 w-16 bg-slate-200 rounded mx-auto" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-8 text-center">
        <p className="text-red-500" role="alert">{error}</p>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="card p-8 text-center">
        <div className="empty-state">
          <div className="empty-icon">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
          <h3 className="empty-title">No hay usuarios</h3>
          <p className="empty-subtitle">No se encontraron usuarios con los filtros actuales.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full" role="grid">
          <thead>
            <tr className="border-b border-slate-200">
              <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider w-12">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={handleSelectAll}
                  className="w-4 h-4 text-gold-500 border-slate-300 rounded focus:ring-gold-500 focus:ring-2"
                  aria-label="Seleccionar todos"
                />
              </th>
              <SortableHeader field="email" label="Email" request={request} onSort={onSort} />
              <SortableHeader field="fullName" label="Nombre" request={request} onSort={onSort} />
              <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Rol
              </th>
              <SortableHeader field="enabled" label="Estado" request={request} onSort={onSort} />
              <SortableHeader field="createdAt" label="Creado" request={request} onSort={onSort} />
              <th scope="col" className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-4">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(user.id)}
                    disabled={user.id === currentUserId}
                    onChange={(e) => handleSelectOne(user.id, e)}
                    className="w-4 h-4 text-gold-500 border-slate-300 rounded focus:ring-gold-500 focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    aria-label={user.id === currentUserId ? 'No puedes seleccionarte a ti mismo' : `Seleccionar ${user.email}`}
                  />
                </td>
                <td className="px-4 py-4">
                  <span className="font-medium text-navy-900">{user.email}</span>
                </td>
                <td className="px-4 py-4">
                  <span className="text-navy-900">{user.fullName}</span>
                </td>
                <td className="px-4 py-4">
                  {roles && roles.length > 0 ? (
                    user.id === currentUserId ? (
                      // Usuario actual: mostrar rol como badge (no editable)
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                        {user.roleId
                          ? roles.find((r) => r.id === user.roleId)?.name || 'Desconocido'
                          : 'Sin rol'}
                      </span>
                    ) : (
                      // Otros usuarios: select editable
                      <select
                        value={user.roleId ?? ''}
                        onChange={(e) => onRoleChange?.(user.id, e.target.value || null)}
                        disabled={loading}
                        className="text-sm border border-slate-300 rounded-lg px-2 py-1 bg-white focus:ring-2 focus:ring-gold-500 focus:border-transparent outline-none"
                        aria-label={`Cambiar rol de ${user.email}`}
                      >
                        <option value="">Sin rol</option>
                        {roles.map((role) => (
                          <option key={role.id} value={role.id}>
                            {role.name}
                          </option>
                        ))}
                      </select>
                    )
                  ) : (
                    <span className="text-slate-400 text-sm">{user.roleId ? 'Cargando...' : 'Sin rol'}</span>
                  )}
                </td>
                <td className="px-4 py-4">
                  <StatusBadge label="" value={user.enabled ? 'UP' : 'DOWN'} />
                </td>
                <td className="px-4 py-4 text-slate-500 whitespace-nowrap">
                  {new Date(user.createdAt).toLocaleDateString('es-ES', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </td>
                <td className="px-4 py-4 text-right">
                  {renderActions ? renderActions(user) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        page={request.page}
        totalPages={totalPages}
        total={total}
        pageSize={request.size}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        loading={loading}
      />
    </div>
  );
}