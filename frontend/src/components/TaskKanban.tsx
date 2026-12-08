import type { ReactNode } from 'react';
import type { TaskDto } from '../types/api';
import { getTaskPriorityInfo, formatDueDate } from '../hooks/useUserTasks';

interface KanbanColumn {
  id: string;
  title: string;
  color: string;
  tasks: TaskDto[];
}

interface TaskKanbanProps {
  tasks: TaskDto[];
  columns?: KanbanColumn[];
  onTaskClick?: (task: TaskDto) => void;
  onTaskStatusChange?: (taskId: string, newStatus: string) => void;
  onTaskEdit?: (task: TaskDto) => void;
  renderTaskCard?: (task: TaskDto) => ReactNode;
  emptyMessage?: string;
}

/**
 * Componente Kanban reutilizable para visualizar tareas por estado.
 * 
 * Columnas por defecto: PENDING, IN_PROGRESS, COMPLETED
 * Se puede personalizar mediante la prop `columns`.
 */
export function TaskKanban({
  tasks,
  columns,
  onTaskClick,
  onTaskStatusChange,
  onTaskEdit,
  renderTaskCard,
  emptyMessage = 'No hay tareas en esta columna',
}: TaskKanbanProps) {
  // Columnas por defecto si no se proporcionan
  const defaultColumns: KanbanColumn[] = [
    { id: 'PENDING', title: 'Pendiente', color: 'bg-blue-50 border-blue-200', tasks: [] },
    { id: 'IN_PROGRESS', title: 'En proceso', color: 'bg-amber-50 border-amber-200', tasks: [] },
    { id: 'COMPLETED', title: 'Terminada', color: 'bg-emerald-50 border-emerald-200', tasks: [] },
  ];

  const activeColumns = columns ?? defaultColumns;

  // Agrupar tareas por estado
  const columnsWithTasks = activeColumns.map((col) => ({
    ...col,
    tasks: tasks.filter((t) => t.status === col.id),
  }));

  const isOverdue = (dueDate: string | null) => {
    if (!dueDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    return due < today;
  };

  const isDueToday = (dueDate: string | null) => {
    if (!dueDate) return false;
    const today = new Date();
    const due = new Date(dueDate);
    return due.getFullYear() === today.getFullYear() &&
           due.getMonth() === today.getMonth() &&
           due.getDate() === today.getDate();
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 min-h-[500px]">
      {columnsWithTasks.map((column) => (
        <div
          key={column.id}
          className={`flex-1 min-w-[280px] max-w-[340px] ${column.color} rounded-xl border p-3 flex flex-col`}
        >
          {/* Header de columna */}
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-navy-900 uppercase tracking-wider flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-navy-900/20" />
              {column.title}
            </h3>
            <span className="text-xs font-medium text-navy-900/60 bg-white/80 px-2 py-0.5 rounded-full">
              {column.tasks.length}
            </span>
          </div>

          {/* Lista de tareas */}
          <div className="flex-1 overflow-y-auto space-y-3 min-h-[400px]">
            {column.tasks.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">{emptyMessage}</p>
            ) : (
              column.tasks.map((task) => {
                const { label: priorityLabel, colorClass } = getTaskPriorityInfo(task.priority);
                const dueDateFormatted = formatDueDate(task.due_date);
                const overdue = isOverdue(task.due_date);
                const dueToday = isDueToday(task.due_date);

                const cardContent = (
                  <div
                    className={`bg-white rounded-lg border shadow-sm hover:shadow-md transition-shadow ${
                      dueToday ? 'ring-2 ring-amber-300' : ''
                    }`}
                    onClick={() => onTaskClick?.(task)}
                    style={{ cursor: onTaskClick ? 'pointer' : 'default' }}
                  >
                    <div className="p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-medium text-navy-900 truncate flex-1">
                          {task.title}
                        </h4>
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded text-[10px] font-bold border ${colorClass} flex-shrink-0`}>
                          {priorityLabel}
                        </span>
                      </div>

                      {task.description && (
                        <p className="text-xs text-slate-600 line-clamp-2">{task.description}</p>
                      )}

                      <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                        {task.assignee_name && (
                          <span className="flex items-center gap-1">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            {task.assignee_name}
                          </span>
                        )}
                        {task.area_name && (
                          <span className="flex items-center gap-1">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            {task.area_name}
                          </span>
                        )}
                      </div>

                      {task.object_type && task.object_id && (
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                          </svg>
                          <span className="font-mono text-[10px] bg-slate-100 px-1 rounded">{task.object_type}:{task.object_id}</span>
                        </div>
                      )}

                      {dueDateFormatted && (
                        <div className={`flex items-center gap-1 text-xs font-medium ${dueToday ? 'text-amber-600' : overdue ? 'text-red-600' : 'text-slate-600'}`}>
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          {dueDateFormatted}
                          {dueToday && <span className="px-1 py-0.5 text-[9px] bg-amber-100 text-amber-700 rounded">HOY</span>}
                          {overdue && !dueToday && <span className="px-1 py-0.5 text-[9px] bg-red-100 text-red-700 rounded">VENCIDA</span>}
                        </div>
                      )}

                      {task.object_url && (
                        <a
                          href={task.object_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-gold-600 hover:text-gold-700 underline mt-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                          Abrir objeto
                        </a>
                      )}
                    </div>

                    {onTaskStatusChange && column.id !== 'COMPLETED' && (
                      <div className="px-3 pb-3 pt-0 border-t border-slate-100">
                        <div className="flex items-center justify-between gap-2">
                          <select
                            value={task.status}
                            onChange={(e) => {
                              e.stopPropagation();
                              onTaskStatusChange(task.id, e.target.value);
                            }}
                            className="flex-1 text-xs border border-slate-200 rounded px-2 py-1 bg-white focus:ring-2 focus:ring-gold-500 focus:border-transparent"
                            aria-label="Cambiar estado"
                          >
                            <option value="PENDING">Pendiente</option>
                            <option value="IN_PROGRESS">En proceso</option>
                            <option value="COMPLETED">Terminada</option>
                          </select>
                          {onTaskEdit && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onTaskEdit(task);
                              }}
                              className="p-1.5 text-slate-400 hover:text-gold-600 hover:bg-gold-50 rounded-lg transition-colors flex-shrink-0"
                              aria-label={`Editar ${task.title}`}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5M11 5a2 2 0 012-2h5a2 2 0 012 2v5M11 5l9 9M11 5l-9 9" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );

                return renderTaskCard ? renderTaskCard(task) : cardContent;
              })
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Hook para obtener las columnas Kanban estándar
 */
export function getDefaultKanbanColumns(): KanbanColumn[] {
  return [
    { id: 'PENDING', title: 'Pendiente', color: 'bg-blue-50 border-blue-200', tasks: [] },
    { id: 'IN_PROGRESS', title: 'En proceso', color: 'bg-amber-50 border-amber-200', tasks: [] },
    { id: 'COMPLETED', title: 'Terminada', color: 'bg-emerald-50 border-emerald-200', tasks: [] },
  ];
}