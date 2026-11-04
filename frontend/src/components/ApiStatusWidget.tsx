import { Widget } from './Widget';

/**
 * Widget de estado de API que muestra métricas clave de salud y rendimiento.
 *
 * Utiliza el componente base Widget para renderizar una tarjeta con:
 * - Título "Estado de API" y estado operativo (verde)
 * - Valor principal "200 OK"
 * - Subtítulo descriptivo
 * - Cuadrícula de 4 métricas simuladas: latencia p95, requests/min, error rate, endpoints críticos
 */
export function ApiStatusWidget() {
  return (
    <Widget
      title="Estado de API"
      status="up"
      value="200 OK"
      subtitle="Latencia • Throughput • Errores"
      loading={false}
      error={null}
    >
      <div className="grid grid-cols-2 gap-4 w-full">
        <div className="flex flex-col gap-1">
          <span className="text-sm text-slate-500">Latencia p95</span>
          <span className="text-sm font-medium text-navy-900">145 ms</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-sm text-slate-500">Requests/min</span>
          <span className="text-sm font-medium text-navy-900">1.2 K</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-sm text-slate-500">Error rate</span>
          <span className="text-sm font-medium text-navy-900">0.12%</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-sm text-slate-500">Endpoints críticos</span>
          <span className="text-sm font-medium text-navy-900">3 / 3 activos</span>
        </div>
      </div>
    </Widget>
  );
}