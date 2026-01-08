import { markSocketSynced, clearSocketSynced } from '../services/api';
import { useCallback, useEffect } from 'react';

export default function useSocketSync(endpointName, { ttl = 30000, autoClear = true } = {}) {

  const markSynced = useCallback(() => {
    markSocketSynced(endpointName);

    if (autoClear && ttl > 0) {
      setTimeout(() => clearSocketSynced(endpointName), ttl);
    }
  }, [endpointName, ttl, autoClear]);


  const clearSynced = useCallback(() => {
    clearSocketSynced(endpointName);
  }, [endpointName]);


  const shouldRefetch = useCallback(() => {
    return !window.__socketSyncedEndpoints?.has?.(endpointName);
  }, [endpointName]);

 
  useEffect(() => {
    return () => clearSocketSynced(endpointName);
  }, [endpointName]);

  return { markSynced, clearSynced, shouldRefetch };
}
