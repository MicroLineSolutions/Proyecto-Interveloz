import { useState } from 'react';
import { useHeatmap } from '../hooks/useUserTasks';

interface CalendarHeatmapProps {
  /** Año a mostrar (default: año actual) */
  year?: number;
  /** Mes a mostrar 1-12 (default: mes actual) */
  month?: number;
  /** Título opcional */
  title?: string;
  /** Mostrar etiqueta de mes */
  showMonthLabel?: boolean;
  /** Tamaño compacto para header */
  compact?: boolean;
  /** Callback al cambiar mes (para navegación externa) */
  onMonthChange?: (year: number, month: number) => void;
}

/**
 * Componente de mapa de calor (heatmap) estilo calendario.
 * Muestra densidad de tareas por fecha de vencimiento.
 * Solo incluye tareas que tienen due_date.
 */
export function CalendarHeatmap({
  year,
  month,
  title,
  showMonthLabel = true,
  compact = false,
  onMonthChange,
}: CalendarHeatmapProps) {
  const today = new Date();
  const defaultYear = year ?? today.getFullYear();
  const defaultMonth = month ?? today.getMonth() + 1; // 1-12

  // Estado interno para navegación cuando no hay control externo
  const [internalYear, setInternalYear] = useState(defaultYear);
  const [internalMonth, setInternalMonth] = useState(defaultMonth);

  // Usar props si vienen controlados, sino estado interno
  const currentYear = year !== undefined ? year : internalYear;
  const currentMonth = month !== undefined ? month : internalMonth;

  const { data, loading, error } = useHeatmap(currentYear, currentMonth);

  // Navegación interna
  const goToMonth = (newYear: number, newMonth: number) => {
    if (onMonthChange) {
      onMonthChange(newYear, newMonth);
    } else {
      setInternalYear(newYear);
      setInternalMonth(newMonth);
    }
  };

  const prevMonth = () => {
    const newMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const newYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    goToMonth(newYear, newMonth);
  };

  const nextMonth = () => {
    const newMonth = currentMonth === 12 ? 1 : currentMonth + 1;
    const newYear = currentMonth === 12 ? currentYear + 1 : currentYear;
    goToMonth(newYear, newMonth);
  };

  const goToToday = () => {
    goToMonth(today.getFullYear(), today.getMonth() + 1);
  };

  // Nombres de meses en español
  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  // Días de la semana en español (Lunes a Domingo)
  const dayNames = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

  // Calcular primer día del mes y días en el mes
  const firstDayOfMonth = new Date(currentYear, currentMonth - 1, 1).getDay(); // 0=Domingo
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();

  // Ajustar para que Lunes=0, Domingo=6
  const firstDayIndex = (firstDayOfMonth + 6) % 7;

  // Crear mapa de intensidades para acceso rápido
  const intensityMap = new Map<string, { count: number; intensity: number }>();
  data.forEach((day) => {
    intensityMap.set(day.date, { count: day.task_count, intensity: day.intensity });
  });

  // Función para obtener color basado en intensidad (0-4)
  const getCellColor = (intensity: number): string => {
    if (intensity === 0) return 'bg-slate-100';
    if (intensity === 1) return 'bg-amber-200';
    if (intensity === 2) return 'bg-amber-400';
    if (intensity === 3) return 'bg-amber-600';
    return 'bg-amber-800'; // intensity >= 4
  };

  // Función para obtener color del texto basado en intensidad
  const getTextColor = (intensity: number): string => {
    if (intensity >= 3) return 'text-white';
    return 'text-navy-900';
  };

  // Función para obtener tooltip
  const getTooltip = (day: number) => {
    const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const info = intensityMap.get(dateStr);
    if (!info || info.count === 0) return 'Sin tareas';
    return `${info.count} tarea${info.count !== 1 ? 's' : ''} vencen este día`;
  };

  if (loading) {
    return (
      <div className={compact ? 'w-48' : 'w-full'} aria-busy="true">
        <div className="flex items-center gap-2 p-2">
          <div className="w-4 h-4 border-2 border-slate-200 border-t-gold-500 rounded-full animate-spin" />
          <span className="text-sm text-slate-500">Cargando heatmap...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={compact ? 'w-48' : 'w-full'} role="alert">
        <p className="text-sm text-red-600 p-2">Error al cargar heatmap</p>
      </div>
    );
  }

  const cellSize = compact ? 'w-8 h-8' : 'w-10 h-10';
  const cellTextSize = compact ? 'text-xs' : 'text-sm';
  const headerSize = compact ? 'text-xs' : 'text-sm';
  const gap = compact ? 'gap-0.5' : 'gap-1';
  const padding = compact ? 'p-2' : 'p-3';

  return (
    <div className={compact ? 'w-56' : 'w-full'} role="img" aria-label={`Mapa de calor de tareas para ${monthNames[currentMonth - 1]} ${currentYear}`}>
      <div className={`bg-white rounded-lg border border-slate-200 ${padding}`}>
        {/* Header: solo navegación de meses */}
        {showMonthLabel && (
          <div className="flex items-center justify-center mb-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevMonth}
                className={`p-1 rounded hover:bg-slate-100 transition-colors ${headerSize}`}
                aria-label="Mes anterior"
                title="Mes anterior"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <h4 className={`font-medium text-navy-900 ${headerSize} min-w-[100px] text-center`}>
                {title ?? `${monthNames[currentMonth - 1]} ${currentYear}`}
              </h4>
              <button
                type="button"
                onClick={nextMonth}
                className={`p-1 rounded hover:bg-slate-100 transition-colors ${headerSize}`}
                aria-label="Mes siguiente"
                title="Mes siguiente"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Grid del calendario */}
        <div className={`grid grid-cols-7 ${gap} text-center`}>
          {/* Encabezados de días de la semana */}
          {dayNames.map((day, i) => (
            <div key={i} className={`font-medium text-slate-500 ${headerSize}`}>
              {day}
            </div>
          ))}

          {/* Celdas vacías antes del primer día */}
          {Array.from({ length: firstDayIndex }).map((_, i) => (
            <div key={`empty-${i}`} className={cellSize} />
          ))}

          {/* Días del mes */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const info = intensityMap.get(dateStr);
            const intensity = info?.intensity ?? 0;
            const count = info?.count ?? 0;

            return (
              <button
                key={day}
                type="button"
                className={`
                  ${cellSize} rounded ${cellTextSize} font-medium transition-colors
                  ${getCellColor(intensity)} ${getTextColor(intensity)}
                  hover:ring-2 hover:ring-gold-500 hover:ring-offset-1
                  focus:outline-none focus:ring-2 focus:ring-gold-500 focus:ring-offset-1
                  ${count > 0 ? 'relative' : ''}
                `}
                title={getTooltip(day)}
                aria-label={`${day} de ${monthNames[currentMonth - 1]}: ${getTooltip(day)}`}
              >
                {day}
                {count > 0 && !compact && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {count > 9 ? '9+' : count}
                  </span>
                )}
              </button>
            );
          })}

          {/* Celdas vacías después del último día para completar la cuadrícula */}
          {Array.from({ length: (7 - ((firstDayIndex + daysInMonth) % 7)) % 7 }).map((_, i) => (
            <div key={`empty-end-${i}`} className={cellSize} />
          ))}
        </div>

        {/* Footer: Leyenda de intensidad + botón "Hoy" */}
        {showMonthLabel && (
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className={`text-slate-400 ${cellTextSize}`}>Bajo</span>
              <div className="flex gap-0.5">
                <div className="w-3 h-3 rounded bg-amber-200" />
                <div className="w-3 h-3 rounded bg-amber-400" />
                <div className="w-3 h-3 rounded bg-amber-600" />
                <div className="w-3 h-3 rounded bg-amber-800" />
              </div>
              <span className={`text-slate-400 ${cellTextSize}`}>Alto</span>
            </div>
            <button
              type="button"
              onClick={goToToday}
              className={`px-2 py-1 rounded text-slate-600 hover:bg-slate-100 transition-colors ${headerSize} font-medium`}
              title="Ir al mes actual"
            >
              Hoy
            </button>
          </div>
        )}

      </div>
    </div>
  );
}