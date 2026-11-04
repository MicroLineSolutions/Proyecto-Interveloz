import type { ReactNode } from 'react';

interface WidgetProps {
  /** Título del widget mostrado en la cabecera. */
  title: string;
  /** Icono SVG opcional para mostrar junto al título. */
  icon?: ReactNode;
  /** Valor principal grande (ej. "12 tareas", "99.9%"). */
  value?: ReactNode;
  /** Subtítulo secundario debajo del valor o título. */
  subtitle?: ReactNode;
  /** Estado del widget: 'up' | 'down' | 'neutral' | undefined. */
  status?: 'up' | 'down' | 'neutral';
  /** Acción opcional (botón) al final del header del widget. */
  action?: ReactNode;
  /** Contenido del cuerpo del widget. */
  children?: ReactNode;
  /** Indica si se muestra esqueleto de carga en lugar del contenido. */
  loading?: boolean;
  /** Mensaje de error opcional. */
  error?: string | null;
}

/** Componente base reutilizable para todos los widgets del dashboard.
 *
 * Estructura: cabecera con título + valor + estado + acción, y cuerpo con contenido.
 * Usa las clases de diseño del mockup (tarjeta blanca, bordes suaves, sombras).
 */
export function Widget({
  title,
  icon,
  value,
  subtitle,
  status,
  action,
  children,
  loading = false,
  error = null,
}: WidgetProps) {
  const statusClass =
    status === 'up' ? 'status-up' : status === 'down' ? 'status-down' : 'status-neutral';
  const statusDot = status === 'up' ? 'dot-up' : status === 'down' ? 'dot-down' : 'dot-neutral';
  const statusLabel =
    status === 'up'
      ? 'Operativo'
      : status === 'down'
        ? 'Fuera de servicio'
        : 'Sin datos';

  return (
    <section className="card h-full">
      <div className="card-header">
        <div className="flex items-center gap-2">
          {icon ? <span className="nav-item-icon">{icon}</span> : null}
          <h2 className="card-title">{title}</h2>
        </div>
        <div className="flex items-center gap-2">
          {value ? <span className="text-2xl font-extrabold text-navy-900">{value}</span> : null}
          {status ? (
            <span className={`status-indicator ${statusClass}`}>
              <span className={statusDot} />
              {statusLabel}
            </span>
          ) : null}
          {action ? <span>{action}</span> : null}
        </div>
      </div>
      {subtitle && (
        <div className="px-6 py-1 border-b border-slate-100 bg-slate-50/50">
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      )}
      <div className="card-body">
        {error ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-sm text-red-600 mb-2">{error}</p>
          </div>
        ) : (
          <div
            className={`flex flex-col items-center justify-center py-8 text-center ${
              loading ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            {loading ? (
              <>
                <div className="w-8 h-8 rounded-full border-4 border-slate-200 border-t-gold-500 animate-spin mb-4" />
                <p className="text-sm text-slate-500">Cargando…</p>
              </>
            ) : (
              children
            )}
          </div>
        )}
      </div>
    </section>
  );
}
