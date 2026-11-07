import { useTasks, getTaskPriorityInfo, formatDueDate } from '../hooks/useTasks';
import type { TaskDto } from '../types/api';

interface TaskDropdownProps {
  open: boolean;
  onClose: () => void;
}

/** Desplegable de tareas pendientes desde el icono de la campana (header). */
export function TaskDropdown({ open, onClose }: TaskDropdownProps) {
  if (!open) return null;

  const { pendingTasks, loading, error, refetch } = useTasks();

  if (loading) {
    return (
      <div className="fixed top-16 right-4 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-navy-900">Tareas pendientes</h3>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold-100 text-gold-700 text-xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-gold-500" />
            {pendingTasks.length} nuevas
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

  return (
    <div className="fixed top-16 right-4 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 z-50">
      <div className="p-4 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-navy-900">Tareas pendientes</h3>
            <p className="text-xs text-slate-500">
              Tienes {pendingTasks.length} tarea{pendingTasks.length !== 1 ? 's' : ''} pendiente{pendingTasks.length !== 1 ? 's' : ''}
            </p>
          </div>
          {pendingTasks.length > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold-100 text-gold-700 text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-gold-500" />
              {pendingTasks.length} nueva{pendingTasks.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto py-2">
        {pendingTasks.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-slate-500 text-sm">No tienes tareas pendientes</p>
          </div>
        ) : (
          pendingTasks.map((task: TaskDto) => {
            const { label: priorityLabel, colorClass } = getTaskPriorityInfo(task.priority);
            const dueDateFormatted = formatDueDate(task.dueDate);
            return (
              <div key={task.taskId} className="px-4 py-3 hover:bg-slate-50 cursor-pointer transition-colors group">
                <div className="flex items-start gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-200 mt-1 group-hover:bg-gold-500 transition-colors" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy-900 truncate">
                      {task.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {task.processKey || 'Sin proceso'}
                    </p>
                    {dueDateFormatted && (
                      <p className="text-xs text-slate-600 font-medium mt-0.5 flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        Vence: {dueDateFormatted}
                      </p>
                    )}
                  </div>
                  <span className={`inline-flex items-center justify-center w-8 h-8 rounded-md text-xs font-bold border ${colorClass}`}>
                    {priorityLabel}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="border-t border-slate-100 px-4 py-3">
        <button
          onClick={onClose}
          className="w-full py-2 text-sm text-gold-600 font-medium hover:bg-gold-50 rounded-lg transition-colors"
        >
          Ver todas las tareas →
        </button>
      </div>
    </div>
  );
}