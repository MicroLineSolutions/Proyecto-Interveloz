import { Widget } from './Widget';
import { getHealth } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import type { HealthResponse } from '../types/api';

/**
 * DbStatusWidget — Dashboard widget showing database health and metrics.
 *
 * Polls `GET /api/health` via `useAsync` and reports whether the database
 * component is UP or DOWN, alongside a few mock DB metrics (connections,
 * size, last migration). Loading and error states are delegated to `Widget`.
 */
export default function DbStatusWidget() {
  const health = useAsync<HealthResponse>(getHealth, true);

  const isUp = health.data?.components?.database === 'UP';
  const metrics: Array<{ label: string; value: string }> = [
    { label: 'Conexiones', value: '8 / 20' },
    { label: 'Tamaño', value: '45 MB' },
    { label: 'Última migración', value: 'V1__create_users_table.sql' },
  ];

  return (
    <Widget
      title="Base de datos"
      status={isUp ? 'up' : 'down'}
      value={health.data?.components?.database || '--'}
      subtitle="PostgreSQL 18 • conexión activa"
      loading={health.loading}
      error={health.error?.message ?? null}
    >
      <div className="grid grid-cols-3 gap-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="flex items-center gap-3">
            <span className="text-sm text-slate-500">{metric.label}</span>
            <span className="text-sm font-medium text-navy-900">{metric.value}</span>
          </div>
        ))}
      </div>
    </Widget>
  );
}
