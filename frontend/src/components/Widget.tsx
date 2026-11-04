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
  /** Estado del widget: 'up' | 'down' | 'warning' | 'info' | undefined. */
  status?: 'up' | 'down' | 'warning' | 'info';
  /** Acción opcional (botón) al final del header del widget. */
  action?: ReactNode;
  /** Contenido del cuerpo del widget. */
  children?: ReactNode;
  /** Indica si se muestra esqueleto de carga en lugar del contenido. */
  loading?: boolean;
  /** Mensaje de error opcional. */
  error?: string | null;
  /** Clase CSS adicional para el grid (ej. "lg:col-span-2"). */
  className?: string;
  /** Variante visual: 'light' (fondo blanco) o 'dark' (fondo oscuro). */
  variant?: 'light' | 'dark';
}

/** Componente base reutilizable para todos los widgets del dashboard.
 *
 * Estructura: cabecera con título + valor + estado + acción, y cuerpo con contenido.
 * Usa las clases de diseño del mockup (tarjeta blanca, bordes suaves, sombras, radio 1rem).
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
  className = '',
  variant = 'light',
}: WidgetProps) {
  const statusClass =
    status === 'up' ? 'status-up' : status === 'down' ? 'status-down' : status === 'warning' ? 'status-warning' : 'status-info';
  const statusDot = status === 'up' ? 'dot-up' : status === 'down' ? 'dot-down' : status === 'warning' ? 'dot-warning' : 'dot-info';
  const statusLabel =
    status === 'up'
      ? 'Operativo'
      : status === 'down'
        ? 'Fuera de servicio'
        : status === 'warning'
          ? 'Advertencia'
          : 'Informativo';

  const isDark = variant === 'dark';
  const cardClass = isDark ? 'card-dark' : 'card';
  const titleColor = isDark ? 'text-white' : 'text-navy-900';
  const subtitleBg = isDark ? 'bg-navy-800/30' : 'bg-slate-50/50';
  const subtitleText = isDark ? 'text-slate-300' : 'text-slate-500';
  const valueColor = isDark ? 'text-white' : 'text-navy-900';

  return (
    <section className={`${cardClass} h-full ${className}`} style={{ backgroundColor: isDark ? 'var(--color-navy-900)' : 'var(--color-white)' }}>
      <div className="card-header">
        <div className="flex items-center gap-2">
          {icon ? <span className="nav-item-icon">{icon}</span> : null}
          <h2 className={`card-title ${titleColor}`}>{title}</h2>
        </div>
        <div className="flex items-center gap-2">
          {value ? <span className={`text-xl font-extrabold ${valueColor}`}>{value}</span> : null}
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
        <div className={`px-6 py-1.5 border-b ${isDark ? 'border-navy-700' : 'border-slate-100'} ${subtitleBg}`}>
          <p className={`text-xs ${subtitleText}`}>{subtitle}</p>
        </div>
      )}
      <div className="card-body" style={{ backgroundColor: isDark ? 'var(--color-navy-900)' : 'var(--color-white)' }}>
        {error ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-sm text-red-400 mb-2">{error}</p>
          </div>
        ) : (
          <div
            className={`flex flex-col items-center justify-center py-8 text-center ${
              loading ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            {loading ? (
              <>
                <div className={`w-8 h-8 rounded-full border-4 ${isDark ? 'border-navy-700' : 'border-slate-200'} border-t-gold-500 animate-spin mb-4`} />
                <p className={isDark ? 'text-slate-400' : 'text-slate-500'}>Cargando…</p>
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