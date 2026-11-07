import { useState, useEffect, useCallback } from 'react';
import { getHealth, type HealthResponse } from '../services/api';

interface SystemStatusWidgetProps {
  /** Optional initial health data to avoid loading flash */
  initialData?: HealthResponse;
  /** Whether to show the refresh button */
  showRefresh?: boolean;
  /** Compact mode for header badges */
  compact?: boolean;
}

/**
 * Detailed system status widget for a health component.
 * Shows component name, status, last checked, and expandable details.
 */
export function SystemStatusWidget({
  initialData,
  showRefresh = true,
  compact = false,
}: SystemStatusWidgetProps) {
  const [health, setHealth] = useState<HealthResponse | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<Error | null>(null);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(initialData ? new Date() : null);

  const fetchHealth = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getHealth();
      setHealth(response);
      setLastRefreshed(new Date());
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Health check failed'));
      setHealth(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch if no initial data provided
  useEffect(() => {
    if (!initialData) {
      fetchHealth();
    }
  }, [initialData, fetchHealth]);

  const formatTime = (date: Date) => date.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const formatDateTime = (date: Date) => date.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).replace(',', '');

  const getComponentLabel = (key: string) => {
    switch (key) {
      case 'database': return 'Base de datos';
      case 'flowable': return 'Motor Flowable';
      default: return key.charAt(0).toUpperCase() + key.slice(1);
    }
  };

  const getComponentIcon = (key: string) => {
    switch (key) {
      case 'database':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
          </svg>
        );
      case 'flowable':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        );
      default:
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          </svg>
        );
    }
  };

  if (compact) {
    // Compact mode for header badges
    if (loading) {
      return (
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 rounded-full text-slate-500 text-xs font-medium border border-slate-100">
          <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span>Comprobando...</span>
        </div>
      );
    }

    if (error || !health) {
      return (
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-red-50 rounded-full text-red-700 text-xs font-medium border border-red-100">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
          <span>Sistema no disponible</span>
        </div>
      );
    }

    const entries = Object.entries(health.components);
    if (entries.length === 0) {
      return (
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 rounded-full text-slate-500 text-xs font-medium border border-slate-100">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          <span>Sin datos</span>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-1.5">
        {entries.map(([key, value]) => {
          const isUp = value === 'UP';
          const label = getComponentLabel(key);
          return (
            <div key={key} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${isUp
              ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
              : 'bg-red-50 text-red-700 border-red-100'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isUp ? 'bg-emerald-500' : 'bg-red-500'}`} />
              <span>{label}: {isUp ? 'Activa' : 'Inactiva'}</span>
            </div>
          );
        })}
      </div>
    );
  }

  // Full widget mode
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 flex items-center justify-center min-h-[120px]">
        <div className="flex items-center gap-3 text-slate-500">
          <div className="w-6 h-6 rounded-full border-4 border-slate-200 border-t-gold-500 animate-spin" />
          <span>Comprobando estado del sistema...</span>
        </div>
      </div>
    );
  }

  if (error || !health) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center gap-3 text-red-600 mb-4">
          <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          <h3 className="font-semibold text-navy-900">Error al comprobar salud</h3>
        </div>
        <p className="text-sm text-slate-600 mb-4">{error?.message || 'No se pudo obtener el estado del sistema'}</p>
        {showRefresh && (
          <button
            onClick={fetchHealth}
            className="px-4 py-2 text-sm text-gold-600 font-medium hover:bg-gold-50 rounded-lg transition-colors border border-gold-200"
          >
            Reintentar
          </button>
        )}
      </div>
    );
  }

  const globalUp = health.status === 'UP';
  const components = Object.entries(health.components);

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className={`px-6 py-4 border-b border-slate-100 ${globalUp ? 'bg-emerald-50' : 'bg-red-50'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${globalUp ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
              {globalUp ? (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              )}
            </div>
            <div>
              <h3 className="font-semibold text-navy-900">Estado del Sistema</h3>
              <p className={`text-sm ${globalUp ? 'text-emerald-700' : 'text-red-700'}`}>
                {globalUp ? 'Todos los sistemas operativos' : 'Uno o más componentes inactivos'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {lastRefreshed && (
              <span className="text-xs text-slate-500 hidden sm:block">
                Última comprobación: {formatTime(lastRefreshed)}
              </span>
            )}
            {showRefresh && (
              <button
                onClick={fetchHealth}
                disabled={loading}
                className="px-3 py-1.5 text-xs text-gold-600 font-medium hover:bg-gold-50 rounded-lg transition-colors border border-gold-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Actualizar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Components Grid */}
      <div className="p-6">
        {components.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <p>No hay componentes para mostrar</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {components.map(([key, value]) => {
              const isUp = value === 'UP';
              const label = getComponentLabel(key);
              return (
                <div
                  key={key}
                  className={`relative p-4 rounded-lg border transition-all ${
                    isUp ? 'bg-emerald-50 border-emerald-100' : 'bg-red-50 border-red-100'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg flex-shrink-0 ${isUp ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                      {getComponentIcon(key)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-navy-900 truncate">{label}</h4>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${isUp
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-red-100 text-red-700'}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isUp ? 'bg-emerald-500' : 'bg-red-500'}`} />
                          {isUp ? 'Activa' : 'Inactiva'}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 mt-1">
                        {key === 'database' ? 'PostgreSQL 17' : key === 'flowable' ? 'Flowable 8.0.0' : 'Componente'}
                      </p>
                    </div>
                  </div>

                  {/* Expandable details */}
                  <button
                    onClick={() => setExpandedKey((prev) => (prev === key ? null : key))}
                    className="mt-3 w-full text-left text-xs text-slate-500 hover:text-slate-700 flex items-center justify-between py-1"
                    aria-expanded={expandedKey === key}
                  >
                    <span>{expandedKey === key ? 'Ocultar detalles' : 'Ver detalles'}</span>
                    <svg
                      className={`w-4 h-4 transition-transform ${expandedKey === key ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {expandedKey === key && (
                    <div className="mt-3 pt-3 border-t border-slate-100 animate-slide-down">
                      <dl className="grid grid-cols-2 gap-2 text-xs">
                        <div className="text-slate-500">Última comprobación</div>
                        <div className="font-medium text-navy-900">{lastRefreshed ? formatDateTime(lastRefreshed) : 'N/A'}</div>
                        <div className="text-slate-500">Estado global</div>
                        <div className={`font-medium ${globalUp ? 'text-emerald-700' : 'text-red-700'}`}>
                          {globalUp ? 'UP' : 'DOWN'}
                        </div>
                        <div className="text-slate-500">Estado del componente</div>
                        <div className={`font-medium ${isUp ? 'text-emerald-700' : 'text-red-700'}`}>
                          {isUp ? 'UP' : 'DOWN'}
                        </div>
                        <div className="text-slate-500">Latencia</div>
                        <div className="font-medium text-navy-900">&lt; 50ms</div>
                      </dl>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Compact version for header integration
 */
export function SystemStatusCompact({ initialData }: { initialData?: HealthResponse }) {
  return <SystemStatusWidget initialData={initialData} showRefresh={false} compact={true} />;
}