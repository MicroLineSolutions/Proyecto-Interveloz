import { useEffect, useState } from 'react';
import { getHealth, type HealthResponse } from '../services/api';
import { SystemStatusWidget } from '../components/SystemStatusWidget';
import { usePermissions } from '../hooks/usePermissions';
import { Permissions } from '../types/permissions';

/**
 * Full-page system status dashboard.
 * Shows detailed health for all components with expandable details.
 */
export function SystemStatusPage() {
  const { hasPermission } = usePermissions();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  const fetchHealth = async () => {
    try {
      setLoading(true);
      const response = await getHealth();
      setHealth(response);
      setLastRefreshed(new Date());
    } catch (err) {
      setHealth(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const formatDateTime = (date: Date) => date.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).replace(',', '');

  const canAccess = hasPermission(Permissions.SISTEMA_ESTADO_ACCESO);

  if (!canAccess) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center p-8">
          <svg className="w-16 h-16 mx-auto text-slate-300 mb-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          <h2 className="text-xl font-semibold text-navy-900 mb-2">Acceso denegado</h2>
          <p className="text-slate-500">No tienes permisos para ver el estado del sistema.</p>
        </div>
      </div>
    );
  }

  const globalUp = health?.status === 'UP';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Estado del Sistema</h1>
          <p className="text-slate-500 mt-1">
            Monitor de salud de componentes de infraestructura
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${globalUp
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
            : 'bg-red-50 text-red-700 border border-red-100'}`}>
            <span className={`w-2 h-2 rounded-full ${globalUp ? 'bg-emerald-500' : 'bg-red-500'}`} />
            {globalUp ? 'Sistema Operativo' : 'Degradado / Caído'}
          </span>
          <button
            onClick={fetchHealth}
            disabled={loading}
            className="px-4 py-2 text-sm text-gold-600 font-medium hover:bg-gold-50 rounded-lg transition-colors border border-gold-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Actualizando...' : 'Actualizar ahora'}
          </button>
        </div>
      </div>

      {/* Last Updated */}
      {lastRefreshed && (
        <div className="flex items-center gap-2 text-sm text-slate-500 bg-slate-50 rounded-lg px-4 py-2">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Última actualización: {formatDateTime(lastRefreshed)}</span>
          {health && (
            <>
              <span className="w-px h-4 bg-slate-200 mx-2" />
              <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-100">
                {health.status}
              </span>
            </>
          )}
        </div>
      )}

      {/* Components Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SystemStatusWidget
          initialData={health ?? undefined}
          showRefresh={false}
        />

        {/* Future: Uptime Chart Placeholder */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-navy-900 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Disponibilidad Histórica (Próximamente)
          </h3>
          <div className="h-64 flex items-center justify-center">
            <div className="text-center text-slate-400">
              <svg className="w-16 h-16 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <p className="text-sm">Gráfico de uptime histórico</p>
              <p className="text-xs mt-1">Próxima mejora: integración con métricas de Prometheus/Grafana</p>
            </div>
          </div>
        </div>
      </div>

      {/* System Info Footer */}
      <details className="group bg-white rounded-xl border border-slate-200">
        <summary className="p-4 cursor-pointer list-none flex items-center justify-between">
          <h3 className="font-medium text-navy-900 flex items-center gap-2">
            <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            </svg>
            Información del Sistema
          </h3>
          <svg className={`w-5 h-5 text-slate-400 transition-transform group-open:rotate-180`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </summary>
        <div className="px-4 pb-4 border-t border-slate-100">
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <dt className="text-slate-500">Entorno</dt>
              <dd className="font-medium text-navy-900">Desarrollo</dd>
            </div>
            <div>
              <dt className="text-slate-500">Backend</dt>
              <dd className="font-medium text-navy-900">Spring Boot 4.0.x + Flowable 8.0.0</dd>
            </div>
            <div>
              <dt className="text-slate-500">Base de Datos</dt>
              <dd className="font-medium text-navy-900">PostgreSQL 17</dd>
            </div>
            <div>
              <dt className="text-slate-500">Frontend</dt>
              <dd className="font-medium text-navy-900">React 19 + Vite + TypeScript</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Endpoint de Salud</dt>
              <dd className="font-medium text-navy-900 font-mono text-xs">GET /api/health</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">WebSocket (Planificado)</dt>
              <dd className="font-medium text-navy-900 font-mono text-xs">ws://host/api/health/ws</dd>
            </div>
          </dl>
        </div>
      </details>
    </div>
  );
}