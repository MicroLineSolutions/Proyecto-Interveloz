import { useState, useEffect } from 'react';
import type { CreateTaskRequest, UpdateTaskRequest, AreaDto } from '../types/api';
import type { UserDto } from '../types/api';

type TaskFormData = CreateTaskRequest | UpdateTaskRequest;

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  loading: boolean;
  areas: AreaDto[];
  users: UserDto[];
  currentUserId: string;
  initialForm: TaskFormData;
  onFormChange: (form: TaskFormData) => void;
  mode: 'create' | 'edit';
  taskTitle?: string;
}

const PRIORITIES = [
  { value: 'BAJA', label: 'Baja', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'MEDIA', label: 'Media', color: 'bg-gold-100 text-gold-700' },
  { value: 'ALTA', label: 'Alta', color: 'bg-orange-100 text-orange-700' },
  { value: 'URGENTE', label: 'Urgente', color: 'bg-red-100 text-red-700' },
];

const STATUSES = [
  { value: 'PENDING', label: 'Pendiente' },
  { value: 'IN_PROGRESS', label: 'En proceso' },
  { value: 'COMPLETED', label: 'Terminada' },
];

export function TaskModal({
  open,
  onClose,
  onSubmit,
  loading,
  areas,
  users,
  currentUserId,
  initialForm,
  onFormChange,
  mode = 'create',
  taskTitle,
}: TaskModalProps) {
  const [form, setForm] = useState<TaskFormData>(initialForm);

  // Sync form with initialForm when modal opens (don't call onFormChange here to avoid infinite loop)
  useEffect(() => {
    if (open) {
      setForm(initialForm);
    }
  }, [open, initialForm]);

  // Handle form changes and sync with parent
  const handleChange = (field: keyof TaskFormData, value: unknown) => {
    const newForm = { ...form, [field]: value };
    setForm(newForm);
    onFormChange(newForm);
  };

  const modalTitle = mode === 'edit' ? `Editar Tarea: ${taskTitle ?? ''}` : 'Nueva Tarea';
  const submitLabel = mode === 'edit' ? 'Guardar cambios' : 'Crear tarea';
  const submittingLabel = mode === 'edit' ? 'Guardando...' : 'Creando...';

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
      <div className="flex min-h-full items-center justify-center p-4">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/50 transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />

        {/* Modal */}
        <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-xl transform transition-all">
          <form onSubmit={onSubmit} className="p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <h2 id="task-modal-title" className="text-xl font-bold text-navy-900 truncate pr-4">
                {modalTitle}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 transition-colors flex-shrink-0"
                aria-label="Cerrar"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Título (obligatorio) */}
            <div>
              <label htmlFor="task-title" className="block text-sm font-medium text-slate-700 mb-1">
                Título <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="task-title"
                value={form.title}
                onChange={(e) => handleChange('title', e.target.value)}
                placeholder="¿Qué hay que hacer?"
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
                required
                autoFocus
              />
            </div>

            {/* Descripción */}
            <div>
              <label htmlFor="task-description" className="block text-sm font-medium text-slate-700 mb-1">
                Descripción
              </label>
              <textarea
                id="task-description"
                value={form.description ?? ''}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Detalles adicionales (opcional)"
                rows={3}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent resize-y"
              />
            </div>

            {/* Row 1: Estado y Prioridad */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="task-status" className="block text-sm font-medium text-slate-700 mb-1">
                  Estado
                </label>
                <select
                  id="task-status"
                  value={form.status ?? 'PENDING'}
                  onChange={(e) => handleChange('status', e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
                >
                  {STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="task-priority" className="block text-sm font-medium text-slate-700 mb-1">
                  Prioridad
                </label>
                <select
                  id="task-priority"
                  value={form.priority ?? 'MEDIA'}
                  onChange={(e) => handleChange('priority', e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Row 2: Fecha y Hora */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="task-due-date" className="block text-sm font-medium text-slate-700 mb-1">
                  Fecha de vencimiento
                </label>
                <input
                  type="date"
                  id="task-due-date"
                  value={form.due_date ?? ''}
                  onChange={(e) => handleChange('due_date', e.target.value || null)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
                />
              </div>

              <div className="flex items-end">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.has_time ?? false}
                    onChange={(e) => handleChange('has_time', e.target.checked)}
                    className="w-4 h-4 text-gold-500 border-slate-300 rounded focus:ring-gold-500"
                  />
                  <span className="text-sm text-slate-700">Incluir hora</span>
                </label>
              </div>
            </div>

            {/* Row 3: Responsable y Área */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="task-assignee" className="block text-sm font-medium text-slate-700 mb-1">
                  Responsable
                </label>
                <select
                  id="task-assignee"
                  value={form.assignee_id ?? ''}
                  onChange={(e) => handleChange('assignee_id', e.target.value || null)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
                >
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName} ({user.email}){user.id === currentUserId ? ' (yo)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="task-area" className="block text-sm font-medium text-slate-700 mb-1">
                  Área
                </label>
                <select
                  id="task-area"
                  value={form.area_id ?? ''}
                  onChange={(e) => handleChange('area_id', e.target.value || null)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
                >
                  <option value="">Sin área</option>
                  {areas.map((area) => (
                    <option key={area.id} value={area.id}>{area.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Objeto vinculado (opcional) */}
            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-sm font-medium text-slate-700 mb-3">Vincular a objeto (opcional)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="task-object-type" className="block text-sm font-medium text-slate-700 mb-1">
                    Tipo de objeto
                  </label>
                  <input
                    type="text"
                    id="task-object-type"
                    value={form.object_type ?? ''}
                    onChange={(e) => handleChange('object_type', e.target.value)}
                    placeholder="Ej: proyecto, cliente, contrato"
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label htmlFor="task-object-id" className="block text-sm font-medium text-slate-700 mb-1">
                    ID del objeto
                  </label>
                  <input
                    type="text"
                    id="task-object-id"
                    value={form.object_id ?? ''}
                    onChange={(e) => handleChange('object_id', e.target.value)}
                    placeholder="Ej: PROJ-123"
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label htmlFor="task-object-url" className="block text-sm font-medium text-slate-700 mb-1">
                    URL del objeto
                  </label>
                  <input
                    type="url"
                    id="task-object-url"
                    value={form.object_url ?? ''}
                    onChange={(e) => handleChange('object_url', e.target.value)}
                    placeholder="https://..."
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-gold-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="btn-secondary"
                disabled={loading}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={loading || !form.title.trim()}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {submittingLabel}
                  </span>
                ) : (
                  submitLabel
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}