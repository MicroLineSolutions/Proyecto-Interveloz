import { useState, useEffect, useCallback } from 'react';
import { getWorkflowTasks, type WorkflowTaskDto } from '../services/api';

/**
 * Hook to poll user workflow tasks from /api/workflow/tasks endpoint (Flowable).
 *
 * @param intervalMs - Polling interval in milliseconds (default: 30000 = 30s)
 * @returns { tasks, pendingTasks, loading, error, refetch }
 */
export function useTasks(intervalMs = 30000) {
  const [tasks, setTasks] = useState<WorkflowTaskDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchTasks = useCallback(async () => {
    try {
      const response = await getWorkflowTasks();
      setTasks(response ?? []);
      setError(null);
    } catch (err) {
      setTasks([]);
      setError(err instanceof Error ? err : new Error('Failed to fetch tasks'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Polling interval
  useEffect(() => {
    const interval = setInterval(fetchTasks, intervalMs);
    return () => clearInterval(interval);
  }, [fetchTasks, intervalMs]);

  // Pending tasks (not completed) sorted by priority desc, then dueDate asc
  const pendingTasks = tasks
    .filter((t) => !t.name.toLowerCase().includes('complet'))
    .sort((a, b) => {
      // Sort by priority descending (higher = more urgent)
      const priorityA = a.priority ?? 0;
      const priorityB = b.priority ?? 0;
      if (priorityA !== priorityB) return priorityB - priorityA;
      // Then by dueDate ascending (earlier due date first)
      if (a.dueDate && b.dueDate) return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return 0;
    });

  const refetch = useCallback(() => {
    setLoading(true);
    fetchTasks();
  }, [fetchTasks]);

  return { tasks, pendingTasks, loading, error, refetch };
}

/**
 * Returns a priority label and color class for a task.
 * Flowable priority: higher number = higher priority (typically 10-100 range)
 */
export function getTaskPriorityInfo(priority: number | null | undefined): { label: string; colorClass: string } {
  if (priority == null || priority <= 0) {
    return { label: 'BAJA', colorClass: 'bg-blue-50 text-blue-700 border-blue-100' };
  }
  if (priority >= 50) {
    return { label: 'ALTA', colorClass: 'bg-red-50 text-red-700 border-red-100' };
  }
  return { label: 'MEDIA', colorClass: 'bg-amber-50 text-amber-700 border-amber-100' };
}

/**
 * Formats a dueDate ISO string to localized Spanish format.
 * Returns null if dueDate is null/undefined.
 */
export function formatDueDate(dueDate: string | null | undefined): string | null {
  if (!dueDate) return null;
  try {
    const date = new Date(dueDate);
    return date.toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).replace(',', '');
  } catch {
    return null;
  }
}