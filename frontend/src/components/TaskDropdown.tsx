import { useAsync } from '../hooks/useAsync';
import { getTasks } from '../services/api';
import type { TaskDto } from '../types/api';

interface TaskDropdownProps {
  open: boolean;
  onClose: () => void;
}

/** Desplegable de tareas pendientes desde el icono de la campana (header). */
export function TaskDropdown({ open, onClose }: TaskDropdownProps) {
  if (!open) return null;

  const tasks = useAsync<TaskDto[]>(getTasks, true);

  const tasksList = tasks.data ?? [];
  const pending = tasksList.filter((t) => !t.name.toLowerCase().includes('complet'));

  if (tasks.loading) {
    return (
      <div className="fixed top-16 right-4 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-navy-900">Tareas pendientes</h3>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold-100 text-gold-700 text-xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-gold-500" />
            5 nuevas
          </span>
        </div>
        <p className="text-xs text-slate-500">Tienes 5 tareas asignadas</p>
        <div className="flex items-center justify-center py-2">
          <div className="w-6 h-6 rounded-full border-4 border-slate-200 border-t-gold-500 animate-spin" />
        </div>
      </div>
    );
  }

  if (tasks.error) {
    return (
      <div className="fixed top-16 right-4 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 p-4">
        <h3 className="text-sm font-bold text-navy-900 mb-2">Tareas pendientes</h3>
        <p className="text-sm text-red-600">{tasks.error.message}</p>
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
              Tienes {tasksList.length} tareas asignadas
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold-100 text-gold-700 text-xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-gold-500" />
            {tasksList.length} nuevas
          </span>
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto py-2">
        {pending.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-slate-500 text-sm">No tienes tareas pendientes</p>
          </div>
        ) : (
          pending.map((task) => (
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
                  <p className="text-xs text-gold-600 font-medium mt-0.5">
                    Hoy, 14:30
                  </p>
                </div>
                <span className={`inline-flex items-center justify-center w-8 h-8 rounded-md text-xs font-bold border ${
                  pending.indexOf(task) === 0
                    ? 'bg-red-50 text-red-700 border-red-100'
                    : 'bg-blue-50 text-blue-700 border-blue-100'
                }`}
                >
                  {pending.indexOf(task) === 0 ? 'ALTA' : 'MEDIA'}
                </span>
              </div>
            </div>
          ))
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
