import type { ReactNode } from 'react';
import { Widget } from './Widget';
import { getWorkflowTasks } from '../services/api';
import type { WorkflowTaskDto } from '../types/api';
import { useAsync } from '../hooks/useAsync';
import { StatusBadge } from './StatusBadge';

/**
 * TasksWidget — Dashboard widget showing the current user's assigned tasks.
 *
 * Fetches active tasks from the backend (`GET /api/workflow/tasks`) and displays up to 5
 * items with name, status badge, priority, and relative creation date.
 * Includes a "Ver todas" action button and handles loading/error/empty states.
 */
export function TasksWidget() {
  const tasks = useAsync(getWorkflowTasks, true);

  const taskItems = tasks.data?.slice(0, 5) ?? [];
  const count = tasks.data?.length ?? 0;

  const formatRelativeDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'hace un momento';
    if (diffMins < 60) return `hace ${diffMins} min`;
    if (diffHours < 24) return `hace ${diffHours} h`;
    if (diffDays < 7) return `hace ${diffDays} d`;
    return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
  };

  const renderTaskItem = (task: WorkflowTaskDto): ReactNode => (
    <div
      key={task.taskId}
      className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0"
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <span className="text-sm font-medium text-navy-900 truncate">{task.name}</span>
        <StatusBadge label="Estado" value="Pendiente" />
      </div>
      <div className="flex items-center gap-3 text-sm text-slate-500 whitespace-nowrap">
        <span className="font-medium">Media</span>
        <time dateTime={task.created}>{formatRelativeDate(task.created)}</time>
      </div>
    </div>
  );

  const emptyContent: ReactNode = (
    <div className="flex flex-col items-center justify-center py-8 text-center text-slate-500">
      <p className="text-sm">No hay tareas asignadas</p>
    </div>
  );

  const actionButton: ReactNode = (
    <button
      type="button"
      className="text-xs text-gold-600 hover:text-gold-700 font-medium transition-colors"
      aria-label="Ver todas las tareas"
    >
      Ver todas
    </button>
  );

  const bodyContent: ReactNode = taskItems.length > 0 ? (
    <div className="w-full">{taskItems.map(renderTaskItem)}</div>
  ) : (
    emptyContent
  );

  return (
    <Widget
      title="Tareas asignadas"
      status="up"
      value={count}
      action={actionButton}
      children={bodyContent}
      loading={tasks.loading}
      error={tasks.error?.message ?? null}
    />
  );
}