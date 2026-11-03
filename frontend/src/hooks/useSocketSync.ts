import { markSocketSynced, clearSocketSynced } from '@/services/api';
import { useCallback, useEffect } from 'react';

interface UseSocketSyncOptions {
  ttl?: number;
  autoClear?: boolean;
}

interface UseSocketSyncReturn {
  markSynced: () => void;
  clearSynced: () => void;
  shouldRefetch: () => boolean;
}

export default function useSocketSync(
  endpointName: string,
  { ttl = 30000, autoClear = true }: UseSocketSyncOptions = {},
): UseSocketSyncReturn {
  const markSynced = useCallback((): void => {
    markSocketSynced(endpointName);
    if (autoClear && ttl > 0) {
      setTimeout(() => clearSocketSynced(endpointName), ttl);
    }
  }, [endpointName, ttl, autoClear]);

  const clearSynced = useCallback((): void => {
    clearSocketSynced(endpointName);
  }, [endpointName]);

  const shouldRefetch = useCallback((): boolean => {
    return !(window as Window & { __socketSyncedEndpoints?: Set<string> })
      .__socketSyncedEndpoints?.has(endpointName);
  }, [endpointName]);

  useEffect(() => {
    return () => clearSocketSynced(endpointName);
  }, [endpointName]);

  return { markSynced, clearSynced, shouldRefetch };
}
