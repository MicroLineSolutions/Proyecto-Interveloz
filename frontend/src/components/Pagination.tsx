import type { ChangeEvent } from 'react';

interface PaginationProps {
  /** Página actual (0-indexed). */
  page: number;
  /** Total de páginas. */
  totalPages: number;
  /** Total de elementos. */
  total: number;
  /** Elementos por página actual. */
  pageSize: number;
  /** Callback al cambiar de página. */
  onPageChange: (page: number) => void;
  /** Callback al cambiar tamaño de página. */
  onPageSizeChange: (size: number) => void;
  /** Indica si hay una petición en curso. */
  loading?: boolean;
}

/** Componente de paginación server-side con selector de tamaño de página. */
export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
  onPageSizeChange,
  loading = false,
}: PaginationProps) {
  if (totalPages <= 1 && total === 0) {
    return <div className="flex items-center justify-between text-sm text-slate-500 py-2">No hay resultados</div>;
  }

  const start = total === 0 ? 0 : page * pageSize + 1;
  const end = Math.min((page + 1) * pageSize, total);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-3 border-t border-slate-100">
      <div className="text-sm text-slate-500">
        Mostrando <span className="font-medium">{start}</span>–<span className="font-medium">{end}</span> de{' '}
        <span className="font-medium">{total}</span> resultados
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="pageSize" className="text-sm text-slate-500">
          Por página:
        </label>
        <select
          id="pageSize"
          value={pageSize}
          onChange={(e: ChangeEvent<HTMLSelectElement>) => onPageSizeChange(Number(e.target.value))}
          className="input w-auto py-1.5 text-sm"
          disabled={loading}
        >
          <option value={10}>10</option>
          <option value={25}>25</option>
          <option value={50}>50</option>
        </select>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 0 || loading}
          className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-50"
          aria-label="Página anterior"
        >
          Anterior
        </button>

        <span className="px-3 text-sm text-slate-500">
          Página <span className="font-medium">{page + 1}</span> de <span className="font-medium">{totalPages}</span>
        </span>

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages - 1 || loading}
          className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-50"
          aria-label="Página siguiente"
        >
          Siguiente
        </button>
      </div>
    </div>
  );
}