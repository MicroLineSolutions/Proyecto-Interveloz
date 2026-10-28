interface StatusBadgeProps {
  /** Human-readable label, e.g. the component name ("database"). */
  label: string;
  /** Status value from the API, e.g. "UP" or "DOWN". */
  value: string;
}

const badgeClassByValue: Record<string, string> = {
  UP: 'badge-up',
  DOWN: 'badge-down',
};

/** Reusable status badge: green for UP, red for DOWN, neutral otherwise. */
export function StatusBadge({ label, value }: StatusBadgeProps) {
  const className = badgeClassByValue[value.trim().toUpperCase()] ?? 'badge-neutral';
  return (
    <span className={`badge ${className}`}>
      {label}: {value}
    </span>
  );
}
