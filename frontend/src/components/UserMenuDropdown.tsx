/** Desplegable de menú de usuario (perfil, preferencias, cambio de contraseña, cerrar sesión). */
export function UserMenuDropdown({
  open,
  onClose,
  userName,
  userEmail,
  userRole,
  onChangePassword,
}: {
  open: boolean;
  onClose: () => void;
  userName: string;
  userEmail: string;
  userRole?: string | null;
  onChangePassword?: () => void;
}) {
  if (!open) return null;

  const initials = userName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="fixed top-16 right-4 w-72 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 animate-in fade-in zoom-in duration-150">
      <div className="p-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-navy-900 text-white text-sm font-bold flex items-center justify-center">
            {initials || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-navy-900">{userName}</h3>
            <p className="text-xs text-slate-500 truncate">{userEmail}</p>
            {userRole && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 mt-0.5">
                Rol: {userRole}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="py-2">
        <button
          onClick={onClose}
          className="w-full flex items-center gap-3 px-4 py-3 text-sm text-navy-900 hover:bg-slate-50 hover:text-navy-700 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2-5-2z" />
          </svg>
          Mi perfil
        </button>

        <button
          onClick={onClose}
          className="w-full flex items-center gap-3 px-4 py-3 text-sm text-navy-900 hover:bg-slate-50 hover:text-navy-700 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 012.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 011.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 01-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 01-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 01-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 01-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 011.066-2.573c-.94-1.543.826-3.31-2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Preferencias
        </button>

        {onChangePassword && (
          <button
            onClick={onChangePassword}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-navy-900 hover:bg-slate-50 hover:text-navy-700 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            Cambiar mi contraseña
          </button>
        )}
      </div>

      <div className="border-t border-slate-100 p-4">
        <button
          onClick={() => {
            localStorage.removeItem('interveloz_jwt');
            onClose();
            window.location.href = '/login';
          }}
          className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7" />
          </svg>
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}