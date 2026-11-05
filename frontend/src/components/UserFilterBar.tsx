import type { ChangeEvent, FormEvent } from 'react';
import type { UserListRequest } from '../types/api';

interface UserFilterBarProps {
  /** Valores actuales de los filtros. */
  filters: Pick<UserListRequest, 'filterEmail' | 'filterName' | 'filterEnabled'>;
  /** Callback cuando cambian los filtros. */
  onChange: (filters: Pick<UserListRequest, 'filterEmail' | 'filterName' | 'filterEnabled'>) => void;
  /** Callback al enviar (filtrar). */
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  /** Callback al limpiar filtros. */
  onClear: () => void;
  /** Indica si hay una petición en curso. */
  loading?: boolean;
}

/** Barra de filtros para listado de usuarios: email, nombre, estado. */
export function UserFilterBar({ filters, onChange, onSubmit, onClear, loading = false }: UserFilterBarProps) {
  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    onChange({
      ...filters,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  return (
    <form onSubmit={onSubmit} className="card p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
        <div className="flex-1 min-w-[200px]">
          <label htmlFor="filterEmail" className="label block mb-1">
            Email
          </label>
          <input
            id="filterEmail"
            name="filterEmail"
            type="email"
            placeholder="Filtrar por email…"
            value={filters.filterEmail ?? ''}
            onChange={handleChange}
            className="input"
            disabled={loading}
          />
        </div>

        <div className="flex-1 min-w-[200px]">
          <label htmlFor="filterName" className="label block mb-1">
            Nombre
          </label>
          <input
            id="filterName"
            name="filterName"
            type="text"
            placeholder="Filtrar por nombre…"
            value={filters.filterName ?? ''}
            onChange={handleChange}
            className="input"
            disabled={loading}
          />
        </div>

        <div className="flex-1 min-w-[180px]">
          <label htmlFor="filterEnabled" className="label block mb-1">
            Estado
          </label>
          <select
            id="filterEnabled"
            name="filterEnabled"
            value={filters.filterEnabled !== undefined ? String(filters.filterEnabled) : ''}
            onChange={handleChange}
            className="input"
            disabled={loading}
          >
            <option value="">Todos</option>
            <option value="true">Habilitado</option>
            <option value="false">Deshabilitado</option>
          </select>
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <button
            type="submit"
            className="btn-primary flex-1 sm:flex-none"
            disabled={loading}
          >
            {loading ? 'Filtrando…' : 'Filtrar'}
          </button>
          <button
            type="button"
            onClick={onClear}
            className="btn-secondary flex-1 sm:flex-none"
            disabled={loading}
          >
            Limpiar
          </button>
        </div>
      </div>
    </form>
  );
}