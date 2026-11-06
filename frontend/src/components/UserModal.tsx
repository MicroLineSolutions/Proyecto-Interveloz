import type { FormEvent, ChangeEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { CreateUserRequest, UpdateUserRequest, ChangePasswordRequest, RoleDto } from '../types/api';
import { getRoles } from '../services/api';

type UserModalMode = 'create' | 'edit' | 'change-password';

interface UserModalProps {
  /** Indica si el modal está abierto. */
  open: boolean;
  /** Callback al cerrar. */
  onClose: () => void;
  /** Modo del modal. */
  mode: UserModalMode;
  /** Título del modal. */
  title: string;
  /** Datos iniciales (para edit). */
  initialData?: Partial<CreateUserRequest | UpdateUserRequest | ChangePasswordRequest>;
  /** Callback al enviar el formulario. */
  onSubmit: (data: CreateUserRequest | UpdateUserRequest | ChangePasswordRequest) => void;
  /** Indica si hay una petición en curso. */
  loading?: boolean;
  /** Error opcional. */
  error?: string | null;
  /** Cuando es true (cambio de propia contraseña), exige currentPassword. Cuando es false (admin), no lo pide. */
  isSelfChange?: boolean;
  /** Roles disponibles para el selector. */
  roles?: RoleDto[];
  /** Rol seleccionado (id). */
  selectedRoleId?: string | null;
  /** Callback al cambiar rol. */
  onRoleChange?: (roleId: string | null) => void;
}

/** Input de contraseña con botón mostrar/ocultar. */
function PasswordInput({
  id,
  name,
  type = 'password',
  value,
  onChange,
  disabled,
  errors,
  showPassword,
  toggleShowPassword,
  autoComplete,
}: {
  id: string;
  name: string;
  type?: 'password' | 'text';
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  errors?: string | null;
  showPassword: boolean;
  toggleShowPassword: () => void;
  autoComplete?: string;
}) {
  const inputType = showPassword ? 'text' : type;
  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={inputType as 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        className={`input pr-12 ${errors ? 'border-red-500 focus:ring-red-500' : ''}`}
        disabled={disabled}
        aria-invalid={errors ? 'true' : 'false'}
      />
      <button
        type="button"
        onClick={toggleShowPassword}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          {showPassword ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7h9.543c-.376 2.053-1.507 4-3.625 5.825zM18.112 15A10.05 10.05 0 0012 9c-4.478 0-8.268 2.943-9.543 7h9.543c.376-2.053 1.507-4 3.625-5.825zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          )}
        </svg>
      </button>
    </div>
  );
}

/** Modal accesible con focus trap, ESC para cerrar, backdrop click. */
export function UserModal({
  open,
  onClose,
  mode,
  title,
  initialData = {},
  onSubmit,
  loading = false,
  error = null,
  isSelfChange = false,
  roles = [],
  selectedRoleId = null,
  onRoleChange,
}: UserModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const initialized = useRef(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Focus trap y restauración de foco
  useEffect(() => {
    if (open) {
      previousActiveElement.current = document.activeElement as HTMLElement;
      document.body.style.overflow = 'hidden';
      // Enfocar primer input
      setTimeout(() => {
        const firstInput = modalRef.current?.querySelector<HTMLInputElement>('input:not([type="hidden"])');
        firstInput?.focus();
      }, 0);
    } else {
      document.body.style.overflow = '';
      previousActiveElement.current?.focus();
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  // Manejar ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    if (open) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  // Inicializar formData cuando se abre el modal o cambia el mode
  useEffect(() => {
    if (!open) {
      initialized.current = false;
      return;
    }
    if (initialized.current) return;
    initialized.current = true;

    if (mode === 'create') {
      setFormData({
        email: '',
        password: '',
        confirmPassword: '',
        fullName: '',
        ...initialData,
      } as Record<string, string>);
    } else if (mode === 'edit') {
      setFormData({
        fullName: '',
        enabled: '',
        ...initialData,
      } as Record<string, string>);
    } else if (mode === 'change-password') {
      setFormData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
        ...initialData,
      } as Record<string, string>);
    }
    setErrors({});
  }, [open, mode]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? String(checked) : value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (mode === 'create') {
      if (!formData.email.trim()) newErrors.email = 'Email es obligatorio';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Formato de email inválido';
      if (!formData.fullName.trim()) newErrors.fullName = 'Nombre completo es obligatorio';
      if (!formData.password) newErrors.password = 'Contraseña es obligatoria';
      else if (formData.password.length < 8) newErrors.password = 'Mínimo 8 caracteres';
      else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(formData.password)) {
        newErrors.password = 'Debe tener mayúscula, minúscula, número y símbolo';
      }
      if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Las contraseñas no coinciden';
    } else if (mode === 'edit') {
      if (formData.fullName !== undefined && !formData.fullName.trim()) {
        newErrors.fullName = 'Nombre completo no puede estar vacío';
      }
    } else if (mode === 'change-password') {
      if (isSelfChange && !formData.currentPassword) newErrors.currentPassword = 'Contraseña actual es obligatoria';
      if (!formData.newPassword) newErrors.newPassword = 'Nueva contraseña es obligatoria';
      else if (formData.newPassword.length < 8) newErrors.newPassword = 'Mínimo 8 caracteres';
      else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(formData.newPassword)) {
        newErrors.newPassword = 'Debe tener mayúscula, minúscula, número y símbolo';
      }
      if (formData.newPassword !== formData.confirmPassword) newErrors.confirmPassword = 'Las contraseñas no coinciden';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    if (mode === 'create') {
      onSubmit({
        email: formData.email,
        password: formData.password,
        fullName: formData.fullName,
      } as CreateUserRequest);
    } else if (mode === 'edit') {
      onSubmit({
        fullName: formData.fullName || undefined,
        enabled: formData.enabled === 'true' ? true : formData.enabled === 'false' ? false : undefined,
      } as UpdateUserRequest);
    } else if (mode === 'change-password') {
      onSubmit({
        currentPassword: isSelfChange ? formData.currentPassword : undefined,
        newPassword: formData.newPassword,
      } as ChangePasswordRequest);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div
        ref={modalRef}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 id="modal-title" className="text-xl font-bold text-navy-900">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Cerrar"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700" role="alert">
              {error}
            </div>
          )}

          {mode === 'create' && (
            <>
              <div>
                <label htmlFor="email" className="label">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={formData.email ?? ''}
                  onChange={handleChange}
                  className={`input ${errors.email ? 'border-red-500 focus:ring-red-500' : ''}`}
                  disabled={loading}
                  aria-invalid={errors.email ? 'true' : 'false'}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                />
                {errors.email && (
                  <span id="email-error" className="hint text-red-500" role="alert">{errors.email}</span>
                )}
              </div>

              <div>
                <label htmlFor="fullName" className="label">
                  Nombre completo
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  value={formData.fullName ?? ''}
                  onChange={handleChange}
                  className={`input ${errors.fullName ? 'border-red-500 focus:ring-red-500' : ''}`}
                  disabled={loading}
                  aria-invalid={errors.fullName ? 'true' : 'false'}
                  aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                />
                {errors.fullName && (
                  <span id="fullName-error" className="hint text-red-500" role="alert">{errors.fullName}</span>
                )}
              </div>

              {roles && roles.length > 0 && (
                <div>
                  <label htmlFor="roleId" className="label">
                    Rol (opcional)
                  </label>
                  <select
                    id="roleId"
                    name="roleId"
                    value={selectedRoleId ?? ''}
                    onChange={(e) => onRoleChange?.(e.target.value || null)}
                    className="input"
                    disabled={loading}
                  >
                    <option value="">Sin rol</option>
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name} {role.description && `— ${role.description}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="password" className="label">
                  Contraseña
                </label>
                <div className="relative">
                  <PasswordInput
                    id="password"
                    name="password"
                    label="Contraseña"
                    value={formData.password ?? ''}
                    onChange={handleChange}
                    disabled={loading}
                    errors={errors.password ?? null}
                    showPassword={showPassword}
                    toggleShowPassword={() => setShowPassword((p) => !p)}
                    autoComplete="new-password"
                  />
                  <PasswordStrengthMeter password={formData.password ?? ''} />
                </div>
                {errors.password && (
                  <span id="password-error" className="hint text-red-500" role="alert">{errors.password}</span>
                )}
                <span id="password-hint" className="hint">Mínimo 8 caracteres: mayúscula, minúscula, número, símbolo (@$!%*?&)</span>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="label">
                  Confirmar contraseña
                </label>
                <PasswordInput
                  id="confirmPassword"
                  name="confirmPassword"
                  label="Confirmar contraseña"
                  value={formData.confirmPassword ?? ''}
                  onChange={handleChange}
                  disabled={loading}
                  errors={errors.confirmPassword ?? null}
                  showPassword={showPassword}
                  toggleShowPassword={() => setShowPassword((p) => !p)}
                  autoComplete="new-password"
                />
                {errors.confirmPassword && (
                  <span id="confirmPassword-error" className="hint text-red-500" role="alert">{errors.confirmPassword}</span>
                )}
              </div>
            </>
          )}

          {mode === 'edit' && (
            <>
              <div>
                <label htmlFor="editFullName" className="label">
                  Nombre completo
                </label>
                <input
                  id="editFullName"
                  name="fullName"
                  type="text"
                  value={formData.fullName ?? ''}
                  onChange={handleChange}
                  className={`input ${errors.fullName ? 'border-red-500 focus:ring-red-500' : ''}`}
                  disabled={loading}
                />
                {errors.fullName && (
                  <span className="hint text-red-500" role="alert">{errors.fullName}</span>
                )}
              </div>

              {roles && roles.length > 0 && (
                <div>
                  <label htmlFor="editRoleId" className="label">
                    Rol
                  </label>
                  <select
                    id="editRoleId"
                    name="roleId"
                    value={selectedRoleId ?? ''}
                    onChange={(e) => onRoleChange?.(e.target.value || null)}
                    className="input"
                    disabled={loading}
                  >
                    <option value="">Sin rol</option>
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name} {role.description && `— ${role.description}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-3">
                <input
                  id="enabled"
                  name="enabled"
                  type="checkbox"
                  checked={formData.enabled === 'true'}
                  onChange={handleChange}
                  className="w-4 h-4 text-gold-500 border-slate-300 rounded focus:ring-gold-500 focus:ring-2"
                  disabled={loading}
                />
                <label htmlFor="enabled" className="label mb-0 cursor-pointer">
                  Usuario habilitado
                </label>
              </div>
            </>
          )}

          {mode === 'change-password' && (
            <>
              {isSelfChange && (
                <div>
                  <label htmlFor="currentPassword" className="label">
                    Contraseña actual
                  </label>
                  <PasswordInput
                    id="currentPassword"
                    name="currentPassword"
                    label="Contraseña actual"
                    value={formData.currentPassword ?? ''}
                    onChange={handleChange}
                    disabled={loading}
                    errors={errors.currentPassword ?? null}
                    showPassword={showPassword}
                    toggleShowPassword={() => setShowPassword((p) => !p)}
                    autoComplete="current-password"
                  />
                  {errors.currentPassword && (
                    <span className="hint text-red-500" role="alert">{errors.currentPassword}</span>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="newPassword" className="label">
                  Nueva contraseña
                </label>
                <div className="relative">
                  <PasswordInput
                    id="newPassword"
                    name="newPassword"
                    label="Nueva contraseña"
                    value={formData.newPassword ?? ''}
                    onChange={handleChange}
                    disabled={loading}
                    errors={errors.newPassword ?? null}
                    showPassword={showPassword}
                    toggleShowPassword={() => setShowPassword((p) => !p)}
                    autoComplete="new-password"
                  />
                  <PasswordStrengthMeter password={formData.newPassword ?? ''} />
                </div>
                {errors.newPassword && (
                  <span id="newPassword-error" className="hint text-red-500" role="alert">{errors.newPassword}</span>
                )}
                <span id="newPassword-hint" className="hint">Mínimo 8 caracteres: mayúscula, minúscula, número, símbolo (@$!%*?&)</span>
              </div>

              <div>
                <label htmlFor="confirmNewPassword" className="label">
                  Confirmar nueva contraseña
                </label>
                <PasswordInput
                  id="confirmNewPassword"
                  name="confirmPassword"
                  label="Confirmar nueva contraseña"
                  value={formData.confirmPassword ?? ''}
                  onChange={handleChange}
                  disabled={loading}
                  errors={errors.confirmPassword ?? null}
                  showPassword={showPassword}
                  toggleShowPassword={() => setShowPassword((p) => !p)}
                  autoComplete="new-password"
                />
                {errors.confirmPassword && (
                  <span className="hint text-red-500" role="alert">{errors.confirmPassword}</span>
                )}
              </div>
            </>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primary flex-1"
              disabled={loading}
            >
              {loading ? 'Guardando…' : mode === 'create' ? 'Crear usuario' : mode === 'edit' ? 'Guardar cambios' : 'Cambiar contraseña'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Medidor visual de fortaleza de contraseña. */
function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) return null;

  const checks = [
    { test: password.length >= 8, label: '8+ chars' },
    { test: /[a-z]/.test(password), label: 'minúscula' },
    { test: /[A-Z]/.test(password), label: 'mayúscula' },
    { test: /\d/.test(password), label: 'número' },
    { test: /[@$!%*?&]/.test(password), label: 'símbolo' },
  ];

  const passed = checks.filter((c) => c.test).length;
  const total = checks.length;
  const percentage = (passed / total) * 100;

  const getColor = () => {
    if (passed <= 1) return 'bg-red-500';
    if (passed <= 3) return 'bg-yellow-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="absolute right-3 top-1/2 -translate-y-1/2 w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
      <div className={`h-full ${getColor()} transition-all duration-300 rounded-full`} style={{ width: `${percentage}%` }} />
    </div>
  );
}