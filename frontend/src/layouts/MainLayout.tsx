import type { ReactNode } from 'react';

interface MainLayoutProps {
  children: ReactNode;
}

/** Page shell: brand header + main slot. No navigation framework this stage. */
export function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Interveloz</h1>
        <p>Base técnica</p>
      </header>
      <main className="app-main">{children}</main>
    </div>
  );
}
