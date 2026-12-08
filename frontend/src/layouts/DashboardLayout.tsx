import { useState, useEffect, useRef, useCallback } from 'react';
import { Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { TaskDropdown } from '../components/TaskDropdown';
import { CalendarHeatmap } from '../components/CalendarHeatmap';
import { UserMenuDropdown } from '../components/UserMenuDropdown';
import { UserModal } from '../components/UserModal';
import { changePassword, getUsers, getRoles } from '../services/api';
import { me, type MeResponse } from '../services/auth';
import { useAsync } from '../hooks/useAsync';
import { usePermissions } from '../hooks/usePermissions';
import { SystemStatusCompact } from '../components/SystemStatusWidget';
import { useTasks } from '../hooks/useTasks';
import { Permissions, type PermissionCode } from '../types/permissions';
import type { UserListResponse, ChangePasswordRequest } from '../types/api';

/** Hook para detectar si estamos en móvil (< lg = 1024px) */
function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    function checkMobile(): void {
      setIsMobile(window.innerWidth < 1024);
    }
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return isMobile;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  /** Required permission to show this nav item */
  permission?: string;
}

const navItems: NavItem[] = [
  {
    label: 'Dashboard',
    path: '/',
    icon: (
      <svg className="nav-item-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    ),
    permission: Permissions.DASHBOARD_ACCESO,
  },
  {
    label: 'Tareas',
    path: '/tareas',
    icon: (
      <svg className="nav-item-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
    permission: Permissions.TAREAS_ACCESO,
  },
  {
    label: 'Estado del Sistema',
    path: '/system-status',
    icon: (
      <svg className="nav-item-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      </svg>
    ),
    permission: Permissions.SISTEMA_ESTADO_ACCESO,
  },
  {
    label: 'Usuarios',
    path: '/usuarios',
    icon: (
      <svg className="nav-item-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
    permission: Permissions.USUARIOS_ACCESO,
  },
  {
    label: 'Roles',
    path: '/roles',
    icon: (
      <svg className="nav-item-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
    permission: Permissions.ROLES_ACCESO,
  },
];

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function DashboardLayout() {
  const isMobile = useIsMobile();
  const { hasPermission } = usePermissions();
  const { pendingTasks } = useTasks();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [taskDropdownOpen, setTaskDropdownOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [calendarDropdownOpen, setCalendarDropdownOpen] = useState(false);
  const [passwordSelfModalOpen, setPasswordSelfModalOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('Usuario');
  const [userEmail, setUserEmail] = useState<string>('');
  const [userRoleName, setUserRoleName] = useState<string | null>(null);
  const taskDropdownRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const calendarDropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  // Obtener datos del usuario autenticado desde /api/auth/me
  const meResult = useAsync<MeResponse>(() => me(), true);

  // Cargar roles SOLO si el usuario tiene permiso ROLES_LEER
  const shouldLoadRoles = hasPermission(Permissions.ROLES_LEER);
  const rolesResult = useAsync(() => getRoles(), shouldLoadRoles);

  // Fetcher estable para usuarios (evita recrear el objeto en cada render)
  const fetchUsers = useCallback(() => getUsers({ page: 0, size: 50, sortBy: 'email', sortDir: 'asc', filterEmail: undefined, filterName: undefined, filterEnabled: undefined }), []);
  
  // Cargar usuarios SOLO si el usuario tiene permiso USUARIOS_LEER
  const shouldLoadUsers = hasPermission(Permissions.USUARIOS_LEER);
  const usersResult = useAsync<UserListResponse>(fetchUsers, shouldLoadUsers);

  // Sincronizar datos del usuario cuando llega la respuesta de /api/auth/me
  useEffect(() => {
    if (meResult.loading || !meResult.data) return;
    const data = meResult.data;
    setCurrentUserId(data.id);
    setUserName(data.fullName || data.email || 'Usuario');
    setUserEmail(data.email);
    setUserRoleName(data.roleName);
  }, [meResult.data, meResult.loading]);

  // Si tiene permiso USUARIOS_LEER, resolver el id del usuario actual en la lista
  // (necesario para el cambio de contraseña propio)
  useEffect(() => {
    if (!shouldLoadUsers || usersResult.loading || !usersResult.data || !userEmail) return;
    const user = usersResult.data.users.find(u => u.email === userEmail);
    if (user) {
      setCurrentUserId(user.id);
    }
  }, [shouldLoadUsers, usersResult.data, usersResult.loading, userEmail]);

  // Si tiene permiso ROLES_LEER, resolver el nombre del rol desde la lista de roles
  // (fallback si no vino en /api/auth/me)
  useEffect(() => {
    if (!shouldLoadRoles || rolesResult.loading || !rolesResult.data || !currentUserId) return;
    // En este punto ya tendríamos roleName del me(), pero por si acaso
    if (!userRoleName && meResult.data?.roleId && rolesResult.data) {
      const role = rolesResult.data.find(r => r.id === meResult.data!.roleId);
      if (role) {
        setUserRoleName(role.name);
      }
    }
  }, [shouldLoadRoles, rolesResult.data, rolesResult.loading, currentUserId, userRoleName, meResult.data?.roleId]);

  useEffect(() => {
    function handleResize(): void {
      setSidebarOpen(false);
      setTaskDropdownOpen(false);
      setUserMenuOpen(false);
    }
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent): void {
      if (taskDropdownRef.current && !taskDropdownRef.current.contains(e.target as Node)) {
        setTaskDropdownOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (calendarDropdownRef.current && !calendarDropdownRef.current.contains(e.target as Node)) {
        setCalendarDropdownOpen(false);
      }
    }
    if (taskDropdownOpen || userMenuOpen || calendarDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [taskDropdownOpen, userMenuOpen, calendarDropdownOpen]);

  function toggleUserMenu(): void {
    setUserMenuOpen((prev) => !prev);
  }

  function toggleCalendarDropdown(): void {
    setCalendarDropdownOpen((prev) => !prev);
  }

  function openPasswordSelfModal(): void {
    setPasswordSelfModalOpen(true);
    setUserMenuOpen(false);
  }

  function closePasswordSelfModal(): void {
    setPasswordSelfModalOpen(false);
  }

  const handlePasswordSelfSubmit = useCallback(async (data: any) => {
    if (!currentUserId) return;
    try {
      await changePassword(currentUserId, data as ChangePasswordRequest);
      alert('Contraseña cambiada correctamente');
      closePasswordSelfModal();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al cambiar contraseña';
      alert(msg);
    }
  }, [currentUserId]);

  function toggleTaskDropdown(): void {
    setTaskDropdownOpen((prev) => !prev);
  }

  function toggleSidebarCollapse(): void {
    setSidebarCollapsed((prev) => !prev);
    setSidebarOpen(false);
  }

  const isActive = (path: string): boolean =>
    location.pathname === path || (path !== '/' && location.pathname.startsWith(path));

  // Ancho del sidebar: 276px expandido / 84px colapsado
  const sidebarWidth = sidebarCollapsed ? 84 : 276;

  // Margin-left para main-area: 0 en movil (< lg), sidebarWidth en desktop (>= lg)
  const mainMarginLeft = isMobile ? 0 : sidebarWidth;

  // Fecha actual formateada
  const currentDate = new Date().toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Breadcrumb items basados en la ruta actual
  const getBreadcrumbItems = (pathname: string) => {
    const segments = pathname.split('/').filter(Boolean);
    const items: Array<{ label: string; path: string }> = [];
    let currentPath = '';
    for (const segment of segments) {
      currentPath += `/${segment}`;
      const label = segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' ');
      items.push({ label, path: currentPath });
    }
    return items;
  };

  const breadcrumbItems = getBreadcrumbItems(location.pathname);

  return (
    <div className="page">
      {/* Sidebar: navy oscuro, colapsible 276px/84px */}
      <aside
        className={`fixed left-0 top-0 h-full bg-navy-900 text-white z-50 flex flex-col transition-all duration-300 overflow-x-hidden ${
          sidebarOpen ? '' : 'translate-x-[-276px] lg:translate-x-0'
        }`}
        style={{ width: sidebarWidth }}
        aria-label="Navegación principal"
      >
        <div className="px-4 py-4 border-b border-navy-800 flex items-center gap-3">
          <Link to="/" className="w-full cursor-pointer" aria-label="Ir al inicio">
            <img
              src="/src/assets/images/interveloz-logo-on-dark.png"
              alt="Interveloz"
              className="w-[80%] h-auto max-w-[200px] min-w-[40px] flex-shrink-0"
            />
          </Link>
        </div>

        <nav className="sidebar-nav flex-1 overflow-y-auto overflow-x-hidden px-2 pb-4" aria-label="Menú principal">
          <div className="nav-group">
            <p className={`nav-group-label text-xs font-bold text-gold-500 uppercase tracking-wider mb-3 px-2 transition-opacity duration-200 ${sidebarCollapsed ? 'opacity-0 invisible' : ''}`}>
              Navegación
            </p>
            {navItems
              .filter((item) => !item.permission || hasPermission(item.permission as PermissionCode))
              .map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`nav-item flex items-center gap-3 px-3 py-3 text-sm font-medium rounded-lg transition-colors truncate ${
                    isActive(item.path)
                      ? 'bg-gold-500 text-navy-900 shadow-sm'
                      : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                  }`}
                  data-testid={`nav-${item.path}`}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <span className="w-5 h-5 flex-shrink-0">{item.icon}</span>
                  {!sidebarCollapsed && (
                    <span className="transition-opacity duration-200 truncate">{item.label}</span>
                  )}
                </Link>
              ))}
          </div>
        </nav>

        {/* Botón Contraer/Expandir menú en la parte inferior */}
        <div className="p-2 border-t border-navy-800">
          <button
            onClick={toggleSidebarCollapse}
            className="w-full flex items-center justify-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-300 rounded-lg hover:bg-navy-800 hover:text-white transition-colors"
            aria-label={sidebarCollapsed ? 'Expandir menú' : 'Contraer menú'}
            title={sidebarCollapsed ? 'Expandir menú' : 'Contraer menú'}
          >
            <svg
              className={`w-5 h-5 transition-transform duration-200 flex-shrink-0 ${
                sidebarCollapsed ? 'rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
            {!sidebarCollapsed && (
              <span className="transition-opacity duration-200">Contraer menú</span>
            )}
          </button>
        </div>
      </aside>

      {/* Sidebar backdrop (mobile) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main area */}
      <div className="main-area flex flex-col min-h-screen" style={{ marginLeft: mainMarginLeft }}>
        {/* Top header (mockup style) */}
        <header className="header-row px-4 sm:px-6 py-3 sm:py-4 bg-white border-b border-slate-200 sticky top-0 z-40 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 text-slate-600"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menú"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            {/* Buscar en el espacio de trabajo - más ancho */}
            <div className="relative hidden sm:flex flex-1 max-w-xl">
              <input
                type="text"
                placeholder="Buscar en el espacio de trabajo…"
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-full bg-slate-50 text-sm text-navy-900 focus:ring-2 focus:ring-gold-500 focus:border-transparent outline-none"
              />
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Estados sistema - dinámicos desde /api/health via SystemStatusCompact */}
            <SystemStatusCompact />

            {/* Widget fecha con dropdown de calendario */}
            <div className="hidden lg:flex items-center gap-3">
              <div className="relative" ref={calendarDropdownRef}>
                <button
                  onClick={toggleCalendarDropdown}
                  className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-full text-slate-700 text-sm font-medium border border-slate-100 hover:bg-slate-100 hover:border-slate-200 transition-colors cursor-pointer"
                  aria-label="Calendario"
                  aria-expanded={calendarDropdownOpen}
                  aria-haspopup="true"
                >
                  <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>{currentDate}</span>
                  <svg className={`w-3 h-3 text-slate-400 transition-transform ${calendarDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {calendarDropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 z-50">
                    <CalendarHeatmap compact showMonthLabel />
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <button
                  onClick={toggleTaskDropdown}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors relative"
                  aria-label="Notificaciones"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  {pendingTasks.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 min-w-[1.25rem] bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center border-2 border-white">
                      {pendingTasks.length > 9 ? '9+' : pendingTasks.length}
                    </span>
                  )}
                </button>
                <div ref={taskDropdownRef}>
                  <TaskDropdown
                    open={taskDropdownOpen}
                    onClose={() => setTaskDropdownOpen(false)}
                    onNavigate={() => { setTaskDropdownOpen(false); navigate('/tareas'); }}
                  />
                </div>
              </div>

              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={toggleUserMenu}
                  className="flex items-center gap-2 ml-2 cursor-pointer"
                  aria-label="Menú de usuario"
                >
                  <div className="hidden sm:flex flex-col items-end text-right">
                    <span className="text-sm font-semibold text-navy-900">{userName}</span>
                    <span className="text-xs text-slate-500">{userEmail}</span>
                    {userRoleName && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 mt-0.5">
                        Rol: {userRoleName}
                      </span>
                    )}
                  </div>
                  <div className="user-avatar w-9 h-9 rounded-full bg-navy-900 text-white text-sm font-bold flex items-center justify-center border border-gold-500/30">
                    {getInitials(userName)}
                  </div>
                  <svg className="w-4 h-4 text-slate-400 hidden sm:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                <UserMenuDropdown
                  open={userMenuOpen}
                  onClose={() => setUserMenuOpen(false)}
                  userName={userName}
                  userEmail={userEmail}
                  userRole={userRoleName}
                  onChangePassword={openPasswordSelfModal}
                />
              </div>
            </div>
          </div>
        </header>

        {/* Breadcrumb + Saludo usuario */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 bg-slate-50 border-b border-slate-100">
          <nav className="flex items-center gap-2 text-sm" aria-label="Navegación">
            <Link to="/" className="flex items-center gap-1 text-slate-500 hover:text-navy-900 transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              <span>Inicio</span>
            </Link>
            {breadcrumbItems.map((item, index) => (
              <span key={item.path} className="flex items-center gap-2">
                <svg className="w-4 h-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                {index === breadcrumbItems.length - 1 ? (
                  <span className="text-slate-900 font-medium">{item.label}</span>
                ) : (
                  <Link to={item.path} className="text-slate-500 hover:text-navy-900 transition-colors">{item.label}</Link>
                )}
              </span>
            ))}
          </nav>
        </div>

        <main className="main-content flex-1 overflow-y-auto bg-slate-50">
          <Outlet />
        </main>
      </div>

      {/* Modal cambiar mi contraseña (self-service) */}
      <UserModal
        open={passwordSelfModalOpen}
        onClose={closePasswordSelfModal}
        mode="change-password"
        title="Cambiar mi contraseña"
        onSubmit={handlePasswordSelfSubmit}
        loading={false}
        isSelfChange={true}
      />
    </div>
  );
}