import { useEffect, useState } from 'react';
import { Widget } from './Widget';
import { me } from '../services/auth';
import type { MeResponse } from '../services/auth';

/**
 * AccountWidget — Widget de detalles de la cuenta de usuario.
 *
 * Obtiene el perfil autenticado mediante `GET /api/auth/me` y lo presenta
 * dentro de un Widget: nombre o email como valor principal, email como
 * subtitulo, avatar con iniciales, estado operativo y una cuadrilla de datos
 * de cuenta (nombre, email, rol y estado) con accion de edicion de perfil.
 */
export default function AccountWidget() {
  const [user, setUser] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadUser(): Promise<void> {
      try {
        const payload = await me();
        if (mounted) {
          setUser(payload);
          setLoading(false);
          setError(null);
        }
      } catch (err) {
        if (mounted) {
          setLoading(false);
          setError(
            err instanceof Error ? err.message : 'Error al cargar la cuenta',
          );
        }
      }
    }

    loadUser();

    return () => {
      mounted = false;
    };
  }, []);

  const fullName = user?.fullName ?? '';
  const email = user?.email ?? '';
  const value = fullName || email;

  const userIcon = (
    <svg
      className="nav-item-icon"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
      />
    </svg>
  );

  const editButton = (
    <button
      type="button"
      className="text-xs text-gold-600 hover:text-gold-700 font-medium transition-colors"
      aria-label="Editar perfil"
    >
      Editar perfil
    </button>
  );

  const detailRow = (label: string, valueText: string) => (
    <div
      key={label}
      className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-100 last:border-0"
    >
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm font-medium text-navy-900">{valueText}</span>
    </div>
  );

  const bodyContent = (
    <div className="w-full">
      {detailRow('Nombre', fullName)}
      {detailRow('Email', email)}
      {detailRow('Rol', 'Administrador')}
      {detailRow('Estado', 'Activo')}
    </div>
  );

  return (
    <Widget
      title="Detalles de cuenta"
      icon={userIcon}
      value={value}
      subtitle={email}
      status="up"
      action={editButton}
      children={bodyContent}
      loading={loading}
      error={error}
    />
  );
}
