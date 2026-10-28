import { useCallback, useEffect, useRef, useState } from 'react';

interface AsyncState<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
}

export interface UseAsyncResult<T> extends AsyncState<T> {
  /** Runs the fetcher again. Only the latest invocation writes state. */
  run: () => Promise<void>;
}

/**
 * Small reusable wrapper around an async fetcher exposing
 * `{ data, error, loading, run }` without any external state library.
 */
export function useAsync<T>(fetcher: () => Promise<T>, immediate = false): UseAsyncResult<T> {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    error: null,
    loading: false,
  });

  // Track the latest fetcher without making `run` depend on its identity.
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  // Monotonic id: responses from stale runs (StrictMode remount, rapid
  // refreshes) are ignored instead of overwriting newer state.
  const requestIdRef = useRef(0);

  const run = useCallback(async (): Promise<void> => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setState({ data: null, error: null, loading: true });
    try {
      const data = await fetcherRef.current();
      if (requestIdRef.current === requestId) {
        setState({ data, error: null, loading: false });
      }
    } catch (error) {
      if (requestIdRef.current === requestId) {
        setState({
          data: null,
          error: error instanceof Error ? error : new Error(String(error)),
          loading: false,
        });
      }
    }
  }, []);

  useEffect(() => {
    if (immediate) {
      void run();
    }
  }, [immediate, run]);

  return { data: state.data, error: state.error, loading: state.loading, run };
}
