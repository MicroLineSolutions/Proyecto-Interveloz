import { useState, useEffect, useCallback } from 'react';
import { getHealth, type HealthResponse } from '../services/api';

/**
 * Hook to poll system health from /api/health endpoint.
 * 
 * @param intervalMs - Polling interval in milliseconds (default: 30000 = 30s)
 * @returns { status, components, loading, error, refetch }
 */
export function useSystemHealth(intervalMs = 30000) {
  const [status, setStatus] = useState<'UP' | 'DOWN' | 'LOADING'>('LOADING');
  const [components, setComponents] = useState<Record<string, 'UP' | 'DOWN'>>({});
  const [error, setError] = useState<Error | null>(null);

  const fetchHealth = useCallback(async () => {
    try {
      const response: HealthResponse = await getHealth();
      setStatus(response.status === 'UP' ? 'UP' : 'DOWN');
      const comps: Record<string, 'UP' | 'DOWN'> = {};
      for (const [key, value] of Object.entries(response.components)) {
        comps[key] = value === 'UP' ? 'UP' : 'DOWN';
      }
      setComponents(comps);
      setError(null);
    } catch (err) {
      setStatus('DOWN');
      setComponents({});
      setError(err instanceof Error ? err : new Error('Health check failed'));
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  // Polling interval
  useEffect(() => {
    const interval = setInterval(fetchHealth, intervalMs);
    return () => clearInterval(interval);
  }, [fetchHealth, intervalMs]);

  const refetch = useCallback(() => {
    fetchHealth();
  }, [fetchHealth]);

  return { status, components, loading: status === 'LOADING', error, refetch };
}