import { useState, useEffect, useCallback } from 'react';
import { getTasksByObject } from '../services/api';
import type { TaskDto } from '../types/api';
import { getTaskPriorityInfo, formatDueDate } from '../hooks/useUserTasks';

interface TaskProgressWidgetProps {
  /** Tipo de objeto (ej: 'cotizacion', 'pedido', 'cliente') */
  objectType: string;
  /** ID del objeto */
  objectId: string;
  /** Título opcional para el widget */
  title?: string;
  /** Modo: 'embedded' para vista integrada, 'modal' para modal */
  mode?: 'embedded' | 'modal';
  /** Callback al cerrar (solo para modo modal) */
  onClose?: () => void;
  /** Mostrar botón de cerrar (solo para modo modal) */
  showCloseButton?: boolean;
  /** Tamaño máximo de altura para embedded */
  maxHeight?: string;
}

/**
 * Componente reutilizable para mostrar progreso de tareas vinculadas a un objeto genérico.
 * Puede usarse como widget embebido en páginas de detalle de objetos o como modal.
 * Se filtra por object_type y object_id (campo idTarea en tablas de objetos).
 */
export function TaskProgressWidget({
  objectType,
  objectId,
  title,
  mode = 'embedded',
  onClose,
  showCloseButton = true,
  maxHeight = '400px',
}: TaskProgressWidgetProps) {
  const [tasks, setTasks] = useState<TaskDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    if (!objectType || !objectId) return;
    try {
      setLoading(true);
      const data = await getTasksByObject(objectType, objectId);
      setTasks(data ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch tasks'));
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, [objectType, objectId]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Calcular estadísticas
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const pendingTasks = tasks.filter((t) => t.status === 'PENDING').length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const statusColors = {
    PENDING: 'bg-slate-100 text-slate-700 border-slate-200',
    IN_PROGRESS: 'bg-amber-100 text-amber-700 border-amber-200',
    COMPLETED: 'bg-green-100 text-green-700 border-green-200',
  };

  const statusLabels = {
    PENDING: 'Pendiente',
    IN_PROGRESS: 'En progreso',
    COMPLETED: 'Completada',
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-8">
          <div className="w-6 h-6 border-3 border-slate-200 border-t-gold-500 rounded-full animate-spin" />
          <span className="ml-2 text-sm text-slate-500">Cargando tareas...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="text-center py-8 text-red-600">
          <p className="text-sm">Error al cargar tareas: {error.message}</p>
          <button
            onClick={fetchTasks}
            className="mt-2 text-xs text-gold-600 hover:underline"
          >
            Reintentar
          </button>
        </div>
      );
    }

    if (totalTasks === 0) {
      return (
        <div className="text-center py-8 text-slate-500">
          <svg className="w-12 h-12 mx-auto text-slate-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
          <p className="text-sm">No hay tareas vinculadas a este objeto</p>
        </div>
      );
    }

    return (
      <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
        {tasks.map((task) => {
          const { label: priorityLabel, colorClass } = getTaskPriorityInfo(task.priority);
          const dueDateFormatted = formatDueDate(task.due_date);
          const isExpanded = expandedTaskId === task.id;

          return (
            <div key={task.id} className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                className="w-full px-4 py-3 flex items-start gap-3 text-left hover:bg-slate-50 transition-colors"
                aria-expanded={isExpanded}
              >
                <div className={`w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0 ${statusColors[task.status as keyof typeof statusColors] || 'bg-slate-200'}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h5 className="text-sm font-medium text-navy-900 truncate flex-1">{task.title}</h5>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${statusColors[task.status as keyof typeof statusColors] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                      {statusLabels[task.status as keyof typeof statusLabels] || task.status}
                    </span>
                    <span className={`inline-flex items-center justify-center w-6 h-6 rounded text-[10px] font-bold border ${colorClass}`}>
                      {priorityLabel}
                    </span>
                  </div>
                  {dueDateFormatted && (
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      Vence: {dueDateFormatted}
                    </p>
                  )}
                  {task.assignee_name && (
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      Asignado a: {task.assignee_name}
                    </p>
                  )}
                </div>
                <svg className={`w-4 h-4 text-slate-400 flex-shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {isExpanded && (
                <div className="px-4 pb-3 border-t border-slate-100 bg-slate-50 text-xs text-slate-600 space-y-2">
                  {task.description && (
                    <p className="whitespace-pre-wrap">{task.description}</p>
                  )}
                  <div className="flex flex-wrap gap-4 text-[11px] text-slate-500">
                    <span>Creada: {task.created_at ? new Date(task.created_at).toLocaleString('es-ES') : '—'}</span>
                    {task.updated_at && <span>Actualizada: {new Date(task.updated_at).toLocaleString('es-ES')}</span>}
                    {task.creator_name && <span>Creada por: {task.creator_name}</span>}
                  </div>
                  {task.object_url && (
                    <a
                      href={task.object_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-gold-600 hover:text-gold-700 underline"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                      Abrir objeto relacionado
                    </a>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const widgetContent = (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      {/* Header con progreso */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
            {title ?? 'Progreso de tareas'}
            {mode === 'embedded' && objectType && objectId && (
              <span className="text-xs text-slate-500 font-normal">({objectType}:{objectId})</span>
            )}
          </h3>
          {mode === 'modal' && showCloseButton && onClose && (
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-navy-900 hover:bg-slate-200 rounded-lg transition-colors"
              aria-label="Cerrar"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Barra de progreso */}
        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gold-500 rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progreso: ${progressPercent}% completado`}
          />
        </div>
        <div className="flex items-center justify-between mt-1.5 text-xs text-slate-500">
          <span>{completedTasks} de {totalTasks} completadas ({progressPercent}%)</span>
          <div className="flex gap-3">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
              <span>{pendingTasks} pendientes</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span>{inProgressTasks} en progreso</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
              <span>{completedTasks} completadas</span>
            </span>
          </div>
        </div>
      </div>

      {/* Lista de tareas */}
      <div className={mode === 'embedded' ? `p-3 overflow-hidden` : 'p-3'} style={mode === 'embedded' ? { maxHeight } : undefined}>
        {renderContent()}
      </div>

      {/* Footer para embedded: link a ver todas las tareas */}
      {mode === 'embedded' && totalTasks > 0 && (
        <div className="px-4 py-2 border-t border-slate-100 bg-slate-50">
          <a
            href={`/tareas?object_type=${encodeURIComponent(objectType)}&object_id=${encodeURIComponent(objectId)}`}
            className="text-sm text-gold-600 hover:text-gold-700 font-medium underline flex items-center justify-center gap-1"
          >
            Ver todas las tareas →
          </a>
        </div>
      )}
    </div>
  );

  if (mode === 'modal') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="task-progress-title">
        <div className="fixed inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
        <div className="relative bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-hidden">
          {widgetContent}
        </div>
      </div>
    );
  }

  return <>{widgetContent}</>;
}

/**
 * Hook para usar el modal de progreso de tareas
 */
export function useTaskProgressModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentObject, setCurrentObject] = useState<{ objectType: string; objectId: string; title?: string } | null>(null);

  const openModal = useCallback((objectType: string, objectId: string, title?: string) => {
    setCurrentObject({ objectType, objectId, title });
    setIsOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    setCurrentObject(null);
  }, []);

  return {
    isOpen,
    openModal,
    closeModal,
    currentObject,
    ModalContent: currentObject ? (
      <TaskProgressWidget
        objectType={currentObject.objectType}
        objectId={currentObject.objectId}
        title={currentObject.title}
        mode="modal"
        onClose={closeModal}
      />
    ) : null,
  };
}