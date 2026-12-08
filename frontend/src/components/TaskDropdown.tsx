import { useState } from 'react';
import { useUserTasks, getTaskPriorityInfo, formatDueDate } from '../hooks/useUserTasks';
import type { TaskSummaryDto } from '../types/api';

interface TaskDropdownProps {
  open: boolean;
  onClose: () => void;
  onNavigate?: () => void;
}

/** Desplegable de tareas pendientes desde el icono de la campana (header). */
export function TaskDropdown({ open, onClose, onNavigate }: TaskDropdownProps) {
  // Hooks SIEMPRE al principio - Rules of Hooks
  const [sortAsc, setSortAsc] = useState(true);
  
  const { openTasks, openCount, overdueCount, loading, error, refetch } = useUserTasks();

  if (!open) return null;

  if (loading) {
    return (
      <div className="fixed top-16 right-4 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-navy-900">Tareas pendientes</h3>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold-100 text-gold-700 text-xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-gold-500" />
            {openCount} nuevas
          </span>
        </div>
        <p className="text-xs text-slate-500">Cargando tareas...</p>
        <div className="flex items-center justify-center py-2">
          <div className="w-6 h-6 rounded-full border-4 border-slate-200 border-t-gold-500 animate-spin" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed top-16 right-4 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-navy-900">Tareas pendientes</h3>
          <button
            onClick={refetch}
            className="text-xs text-gold-600 hover:underline"
            aria-label="Reintentar"
          >
            Reintentar
          </button>
        </div>
        <p className="text-sm text-red-600">{error.message}</p>
      </div>
    );
  }

  // Verificar si la tarea vence hoy (definido ANTES de usarse)
  const isDueToday = (dueDate: string | null) => {
    if (!dueDate) return false;
    const today = new Date();
    const due = new Date(dueDate);
    return due.getFullYear() === today.getFullYear() &&
           due.getMonth() === today.getMonth() &&
           due.getDate() === today.getDate();
  };

  // Contar tareas que vencen hoy
  const dueTodayCount = openTasks.filter((t) => isDueToday(t.due_date)).length;

  // Ordenar: más antiguas primero (ASC created_at), con toggle para más nuevas primero
  // Por defecto ASC (más antiguas primero)
  const sortedTasks = [...openTasks].sort((a, b) => {
    const dateA = new Date(a.created_at).getTime();
    const dateB = new Date(b.created_at).getTime();
    return sortAsc ? dateA - dateB : dateB - dateA;
  });

  return (
    <div className="fixed top-16 right-4 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 z-50">
      <div className="p-4 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-navy-900">Tareas pendientes</h3>
            <p className="text-xs text-slate-500">
              Tienes {openCount} tarea{openCount !== 1 ? 's' : ''} pendiente{openCount !== 1 ? 's' : ''}
              {dueTodayCount > 0 && (
                <span className="ml-2 text-amber-600 font-medium">· {dueTodayCount} vencen hoy</span>
              )}
              {overdueCount > 0 && <span className="ml-2 text-red-600 font-medium">· {overdueCount} vencida{overdueCount !== 1 ? 's' : ''}</span>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {openCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold-100 text-gold-700 text-xs font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-gold-500" />
                {openCount} nueva{openCount !== 1 ? 's' : ''}
              </span>
            )}
            <button
              onClick={() => setSortAsc(!sortAsc)}
              className="p-1.5 text-slate-400 hover:text-navy-900 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label={sortAsc ? 'Ordenar: más nuevas primero' : 'Ordenar: más antiguas primero'}
              title={sortAsc ? 'Más antiguas primero (clic para invertir)' : 'Más nuevas primero (clic para invertir)'}
            >
              {sortAsc ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto py-2">
        {openTasks.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-slate-500 text-sm">No tienes tareas pendientes</p>
          </div>
        ) : (
          sortedTasks.map((task: TaskSummaryDto) => {
            const { label: priorityLabel, colorClass } = getTaskPriorityInfo(task.priority);
            const dueDateFormatted = formatDueDate(task.due_date);
            const dueToday = isDueToday(task.due_date);
            return (
              <div
                key={task.id}
                className={`px-4 py-3 hover:bg-slate-50 cursor-pointer transition-colors group ${dueToday ? 'bg-amber-50' : ''}`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-2.5 h-2.5 rounded-full mt-1 ${dueToday ? 'bg-amber-500' : 'bg-slate-200'} group-hover:bg-gold-500 transition-colors`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy-900 truncate">
                      {task.title}
                    </p>
                    {task.object_type && task.object_id && (
                      <p className="text-xs text-slate-500 truncate flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                        </svg>
                        {task.object_type}:{task.object_id}
                      </p>
                    )}
                    {dueDateFormatted && (
                      <p className={`text-xs font-medium mt-0.5 flex items-center gap-1 ${dueToday ? 'text-amber-600' : 'text-slate-600'}`}>
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        Vence: {dueDateFormatted}
                        {dueToday && <span className="ml-1 px-1 py-0.5 text-[10px] bg-amber-100 text-amber-700 rounded">HOY</span>}
                      </p>
                    )}
                  </div>
                  <span className={`inline-flex items-center justify-center w-8 h-8 rounded-md text-xs font-bold border ${colorClass}`}>
                    {priorityLabel}
                  </span>
                </div>
                {task.object_url && (
                  <a
                    href={task.object_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block mt-2 text-xs text-gold-600 hover:text-gold-700 underline flex items-center gap-1"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    Abrir objeto
                  </a>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="border-t border-slate-100 px-4 py-3">
        <button
          onClick={onNavigate ?? onClose}
          className="w-full py-2 text-sm text-gold-600 font-medium hover:bg-gold-50 rounded-lg transition-colors"
        >
          Ver todas las tareas →
        </button>
      </div>
    </div>
  );
}