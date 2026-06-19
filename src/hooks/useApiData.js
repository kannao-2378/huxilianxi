import { useState, useEffect, useRef } from 'react';
import { getSessions, saveSession, updateSession, deleteSession, clearSessions, getSettings, saveSettings } from '../services/apiService';

/**
 * API-backed storage hook that replaces useLocalStorage.
 * Syncs data with the backend server so data is shared across browsers.
 */
export function useApiData(type, initialValue) {
  const [data, setData] = useState(initialValue);
  const [loaded, setLoaded] = useState(false);
  const initRef = useRef(false);

  // Load from server on mount
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    (async () => {
      try {
        if (type === 'sessions') {
          const sessions = await getSessions();
          setData(sessions || []);
        } else if (type === 'settings') {
          const settings = await getSettings();
          setData(settings || initialValue);
        }
      } catch (err) {
        console.error('Failed to load data from server:', err);
      }
      setLoaded(true);
    })();
  }, [type]);

  return [data, setData, loaded];
}

export { saveSession, updateSession, deleteSession, clearSessions, saveSettings };
