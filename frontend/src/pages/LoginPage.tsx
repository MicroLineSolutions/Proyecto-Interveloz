import { useState } from 'react';
import type { FormEvent, ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, AuthError } from '../services/auth';

interface LoginForm {
  email: string;
  password: string;
}

interface LoginFormErrors {
  email?: string;
  password?: string;
  submit?: string;
}

/**
 * Login page: form → POST /api/auth/login → store JWT → navigate to "/".
 *
 * Validation:
 * - Email required, basic format check
 * - Password required
 *
 * On submit:
 * - POST /api/auth/login
 * - On 200: store token in localStorage, navigate to "/"
 * - On 401: show "Credenciales inválidas"
 * - On network/other: show generic error
 */
export function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<LoginForm>({ email: '', password: '' });
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function validate(): LoginFormErrors {
    const newErrors: LoginFormErrors = {};
    if (!form.email.trim()) {
      newErrors.email = 'El email es obligatorio';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email = 'Formato de email inválido';
    }
    if (!form.password) {
      newErrors.password = 'La contraseña es obligatoria';
    }
    return newErrors;
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>): void {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof LoginFormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setLoading(true);
    setErrors({});
    try {
      await login(form.email, form.password);
      navigate('/');
    } catch (error) {
      if (error instanceof AuthError && error.status === 401) {
        setErrors({ submit: error.message });
      } else if (error instanceof AuthError) {
        setErrors({ submit: error.message });
      } else {
        setErrors({ submit: 'Error de conexión. Intente nuevamente.' });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page min-h-screen flex items-center justify-center p-4 bg-navy-900">
      <main className="card-dark w-full max-w-md p-8">
        <div className="flex justify-center mb-8">
          <img
            src="/src/assets/images/interveloz-logo-on-dark.png"
            alt="Interveloz"
            className="h-10 w-auto"
          />
        </div>
        <h1 className="mb-8 text-2xl font-extrabold text-center text-white">
          Iniciar sesión
        </h1>
        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-4">
            <label htmlFor="email" className="label-dark">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              className="input input-dark"
              value={form.email}
              onChange={handleChange}
              disabled={loading}
              aria-invalid={errors.email ? 'true' : 'false'}
              aria-describedby={errors.email ? 'email-error' : undefined}
            />
            {errors.email && (
              <span id="email-error" className="hint-dark text-red-400" role="alert">
                {errors.email}
              </span>
            )}
          </div>

          <div className="mb-6">
            <label htmlFor="password" className="label-dark">
              Contraseña
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="input input-dark pr-12"
                value={form.password}
                onChange={handleChange}
                disabled={loading}
                aria-invalid={errors.password ? 'true' : 'false'}
                aria-describedby={errors.password ? 'password-error' : undefined}
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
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
            {errors.password && (
              <span id="password-error" className="hint-dark text-red-400" role="alert">
                {errors.password}
              </span>
            )}
          </div>

          {errors.submit && (
            <div className="mb-6 p-4 bg-red-900/30 border-2 border-red-600/60 rounded-xl text-base font-medium text-red-200 shadow-lg shadow-red-900/20 flex items-start gap-3" role="alert">
              <svg className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-300" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <span>{errors.submit}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-lg font-medium text-white bg-gold-500 hover:bg-gold-600 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            disabled={loading}
          >
            {loading ? 'Iniciando sesión…' : 'Iniciar sesión'}
          </button>
        </form>

        <p className="mt-8 pt-6 border-t border-navy-700 text-sm text-center text-slate-400">
          Usuario de prueba: <code className="text-white font-semibold">admin@interveloz.local</code> /{' '}
          <code className="text-white font-semibold">Admin123!</code>
        </p>
      </main>
    </div>
  );
}
