import type { ReactNode } from 'react';

interface DataCardProps {
  title: string;
  /** Renders a loading indicator instead of/in above the children. */
  loading?: boolean;
  /** Renders the error message when set (e.g. an ApiError message). */
  error?: string | null;
  children?: ReactNode;
}

/** Reusable card shell: title row + optional loading/error state + children. */
export function DataCard({ title, loading = false, error = null, children }: DataCardProps) {
  return (
    <section className="card">
      <div className="card-header">
        <h2>{title}</h2>
        {loading ? <span className="badge badge-neutral">Loading…</span> : null}
      </div>
      {error ? <p className="card-error">{error}</p> : null}
      {children}
    </section>
  );
}
