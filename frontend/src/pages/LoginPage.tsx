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
        setErrors({ submit: 'Credenciales inválidas' });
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
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              className="input input-dark"
              value={form.password}
              onChange={handleChange}
              disabled={loading}
              aria-invalid={errors.password ? 'true' : 'false'}
              aria-describedby={errors.password ? 'password-error' : undefined}
            />
            {errors.password && (
              <span id="password-error" className="hint-dark text-red-400" role="alert">
                {errors.password}
              </span>
            )}
          </div>

          {errors.submit && (
            <div className="mb-6 p-3 bg-red-900/20 border border-red-700/50 rounded-lg text-sm text-red-400" role="alert">
              {errors.submit}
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
