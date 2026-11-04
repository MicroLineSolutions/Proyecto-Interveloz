import { TasksWidget } from '../components/TasksWidget';
import AccountWidget from '../components/AccountWidget';
import SystemHealthWidget from '../components/SystemHealthWidget';
import DbStatusWidget from '../components/DbStatusWidget';
import { ApiStatusWidget } from '../components/ApiStatusWidget';
import { useAsync } from '../hooks/useAsync';
import { getHealth, getTasks } from '../services/api';
import type { HealthResponse, TaskDto } from '../types/api';
import { StatusBadge } from '../components/StatusBadge';

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
}

/** Tarjeta de estadística estilo mockup: icono coloreado + valor grande + título. */
function StatCard({ title, value, icon, iconBg, iconColor }: StatCardProps) {
  return (
    <section className="card h-full">
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg}`}>
            <span className={`w-6 h-6 ${iconColor}`}>{icon}</span>
          </div>
        </div>
        <div className="text-3xl font-extrabold text-navy-900 mb-1">{value}</div>
        <div className="text-sm text-slate-500">{title}</div>
      </div>
    </section>
  );
}

/** Sección de estado del sistema (panel derecho del mockup). */
function SystemStatusPanel() {
  const health = useAsync<HealthResponse>(getHealth, true);

  const components = [
    { key: 'database', label: 'Base de datos', icon: '🗄️' },
    { key: 'flowable', label: 'Motor BPMN', icon: '⚙️' },
    { key: 'api', label: 'API REST', icon: '🌐' },
    { key: 'cache', label: 'Caché Redis', icon: '⚡' },
  ];

  return (
    <section className="card h-full">
      <div className="card-header">
        <h2 className="card-title">Estado del sistema</h2>
      </div>
      <div className="card-body p-6 space-y-4">
        {health.loading ? (
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-200 animate-pulse" />
                <div className="flex-1">
                  <div className="h-4 w-3/4 bg-slate-200 animate-pulse rounded" />
                  <div className="h-3 w-1/2 bg-slate-200 animate-pulse rounded mt-1" />
                </div>
              </div>
            ))}
          </div>
        ) : health.error ? (
          <div className="text-center text-red-600">Error al cargar estado</div>
        ) : (
          components.map((comp) => {
            const status = health.data?.components?.[comp.key] ?? 'UNKNOWN';
            const isUp = status === 'UP';
            return (
              <div key={comp.key} className="flex items-center gap-3">
                <span className="text-xl">{comp.icon}</span>
                <div className="flex-1">
                  <div className="font-medium text-navy-900">{comp.label}</div>
                  <div className="text-sm text-slate-500">
                    {isUp ? 'Operativo' : 'Fuera de servicio'}
                  </div>
                </div>
                <StatusBadge label="" value={status} />
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

/** Proyectos recientes (placeholder tabla). */
function RecentProjectsTable() {
  const projects = [
    { name: 'Portal de clientes', progress: 75, status: 'En progreso', due: '15 dic 2026' },
    { name: 'Migración BD', progress: 100, status: 'Completado', due: '01 dic 2026' },
    { name: 'API integraciones', progress: 45, status: 'En progreso', due: '28 dic 2026' },
    { name: 'Rediseño UI', progress: 10, status: 'Planificado', due: '15 ene 2027' },
  ];

  return (
    <section className="card h-full">
      <div className="card-header flex items-center justify-between">
        <h2 className="card-title">Proyectos recientes</h2>
        <button className="text-sm text-gold-600 hover:text-gold-700 font-medium">Ver todos</button>
      </div>
      <div className="card-body p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 font-medium text-slate-500">Proyecto</th>
                <th className="text-left py-3 font-medium text-slate-500">Progreso</th>
                <th className="text-left py-3 font-medium text-slate-500">Estado</th>
                <th className="text-left py-3 font-medium text-slate-500">Entrega</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {projects.map((p) => (
                <tr key={p.name} className="hover:bg-slate-50">
                  <td className="py-4 font-medium text-navy-900">{p.name}</td>
                  <td className="py-4">
                    <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gold-500 rounded-full transition-all"
                        style={{ width: `${p.progress}%` }}
                      />
                    </div>
                  </td>
                  <td className="py-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        p.status === 'Completado'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : p.status === 'En progreso'
                            ? 'bg-gold-50 text-gold-700 border border-gold-100'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="py-4 text-slate-500">{p.due}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function DashboardPage() {
  const tasks = useAsync<TaskDto[]>(getTasks, true);

  const tasksCount = tasks.data?.length ?? 0;
  const projectsActive = 12;
  const teamMembers = 24;
  const productivity = 87;

  // Hero greeting
  const token = localStorage.getItem('interveloz_jwt');
  let userName = 'Alejandro';
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      userName = payload.fullName?.split(' ')[0] || 'Alejandro';
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Buenos días, {userName}</h1>
          <p className="text-slate-500 mt-1">Aquí tienes un resumen de tu espacio de trabajo hoy.</p>
        </div>
      </div>

      {/* Stats cards (4 cards como mockup) */}
      <div className="stats-grid">
        <StatCard
          title="Proyectos activos"
          value={projectsActive.toString()}
          icon={<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>}
          iconBg="bg-blue-100"
          iconColor="text-blue-600"
        />
        <StatCard
          title="Tareas pendientes"
          value={tasksCount.toString().padStart(2, '0')}
          icon={<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>}
          iconBg="bg-emerald-100"
          iconColor="text-emerald-600"
        />
        <StatCard
          title="Miembros del equipo"
          value={teamMembers.toString()}
          icon={<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
          iconBg="bg-purple-100"
          iconColor="text-purple-600"
        />
        <StatCard
          title="Productividad"
          value={`${productivity}%`}
          icon={<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
          iconBg="bg-orange-100"
          iconColor="text-orange-600"
        />
      </div>

      {/* Grid principal: proyectos + sistema + widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna izquierda: proyectos + widgets (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          <RecentProjectsTable />

          {/* Widgets en grid responsivo: 1 col <640, 2 col 640-1023, 3 col 1024-1279, 5 col ≥1280 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
            <TasksWidget />
            <AccountWidget />
            <SystemHealthWidget />
            <DbStatusWidget />
            <ApiStatusWidget />
          </div>
        </div>

        {/* Columna derecha: estado del sistema (1/3) */}
        <div className="space-y-6">
          <SystemStatusPanel />

          {/* Placeholder para más paneles */}
          <section className="card h-full">
            <div className="card-header">
              <h2 className="card-title">Actividad reciente</h2>
            </div>
            <div className="card-body p-6 space-y-4">
              <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                <div className="w-8 h-8 rounded-full bg-gold-100 flex items-center justify-center text-gold-600 text-xs">
                  <svg fill="currentColor" viewBox="0 0 20 20"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" /></svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-navy-900">Nuevo proyecto creado</p>
                  <p className="text-xs text-slate-500">Portal de clientes v2.0 iniciado</p>
                </div>
                <span className="text-xs text-slate-400">Hace 2h</span>
              </div>
              <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 text-xs">
                  <svg fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-navy-900">Migración BD completada</p>
                  <p className="text-xs text-slate-500">Versión V1__create_users_table.sql aplicada</p>
                </div>
                <span className="text-xs text-slate-400">Hace 5h</span>
              </div>
              <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs">
                  <svg fill="currentColor" viewBox="0 0 20 20"><path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" /></svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-navy-900">Nueva tarea asignada</p>
                  <p className="text-xs text-slate-500">Revisar integración API pagos</p>
                </div>
                <span className="text-xs text-slate-400">Hace 1d</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}