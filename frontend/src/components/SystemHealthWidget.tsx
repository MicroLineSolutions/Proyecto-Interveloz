import { useAsync } from '../hooks/useAsync';
import type { HealthResponse } from '../types/api';
import { getHealth } from '../services/api';
import { Widget } from './Widget';
import { StatusBadge } from './StatusBadge';

/**
 * Widget de salud del sistema que muestra el estado general y el estado de
 * cada componente consultando `GET /api/health`.
 *
 * - Estado general derivado de `health.data.status` (UP -> 'up', resto -> 'down').
 * - Valor principal con el estado devuelto por la API.
 * - Cuadrícula de indicadores por componente usando StatusBadge.
 * - Estados de carga y error delegados al Widget base mediante loading/error.
 */
export default function SystemHealthWidget() {
  const health = useAsync<HealthResponse>(getHealth);

  const status = health.data?.status === 'UP' ? 'up' : 'down';
  const components = health.data?.components ?? {};

  return (
    <Widget
      title="Salud del sistema"
      status={status}
      value={health.data?.status}
      loading={health.loading}
      error={health.error?.message ?? null}
      variant="dark"
    >
      <div className="grid grid-cols-2 gap-2 w-full">
        {Object.entries(components).map(([name, componentStatus]) => (
          <StatusBadge key={name} label={name} value={componentStatus} />
        ))}
      </div>
    </Widget>
  );
}
