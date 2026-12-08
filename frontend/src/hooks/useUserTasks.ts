import { useState, useEffect, useCallback } from 'react';
import { getMyTasks, getMyOpenTasks, countMyOpenTasks, countMyOverdueTasks, getHeatmap } from '../services/api';
import type { TaskSummaryDto, HeatmapDayDto } from '../types/api';

/**
 * Hook para obtener tareas del usuario actual usando el nuevo API de tareas (/api/tasks).
 *
 * @param intervalMs - Intervalo de polling en milisegundos (default: 30000 = 30s)
 * @returns { tasks, openTasks, openCount, overdueCount, loading, error, refetch }
 */
export function useUserTasks(intervalMs = 30000) {
  const [tasks, setTasks] = useState<TaskSummaryDto[]>([]);
  const [openTasks, setOpenTasks] = useState<TaskSummaryDto[]>([]);
  const [openCount, setOpenCount] = useState(0);
  const [overdueCount, setOverdueCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchTasks = useCallback(async () => {
    try {
      const [allTasks, openTaskList, openCnt, overdueCnt] = await Promise.all([
        getMyTasks(true), // ascending
        getMyOpenTasks(true),
        countMyOpenTasks(),
        countMyOverdueTasks(),
      ]);
      setTasks(allTasks ?? []);
      setOpenTasks(openTaskList ?? []);
      setOpenCount(openCnt ?? 0);
      setOverdueCount(overdueCnt ?? 0);
      setError(null);
    } catch (err) {
      setTasks([]);
      setOpenTasks([]);
      setOpenCount(0);
      setOverdueCount(0);
      setError(err instanceof Error ? err : new Error('Failed to fetch user tasks'));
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

  const refetch = useCallback(() => {
    setLoading(true);
    fetchTasks();
  }, [fetchTasks]);

  return { tasks, openTasks, openCount, overdueCount, loading, error, refetch };
}

/**
 * Hook para obtener el heatmap de tareas por fecha.
 */
export function useHeatmap(year: number, month: number) {
  const [data, setData] = useState<HeatmapDayDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchHeatmap = useCallback(async () => {
    try {
      const response = await getHeatmap(year, month);
      setData(response ?? []);
      setError(null);
    } catch (err) {
      setData([]);
      setError(err instanceof Error ? err : new Error('Failed to fetch heatmap'));
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    fetchHeatmap();
  }, [fetchHeatmap]);

  return { data, loading, error, refetch: fetchHeatmap };
}

/**
 * Returns a priority label and color class for a task.
 * Task priority: string value (BAJA, MEDIA, ALTA, etc.)
 */
export function getTaskPriorityInfo(priority: string | null | undefined): { label: string; colorClass: string } {
  if (!priority || priority === 'BAJA') {
    return { label: 'BAJA', colorClass: 'bg-blue-50 text-blue-700 border-blue-100' };
  }
  if (priority === 'ALTA') {
    return { label: 'ALTA', colorClass: 'bg-red-50 text-red-700 border-red-100' };
  }
  // MEDIA or any other value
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