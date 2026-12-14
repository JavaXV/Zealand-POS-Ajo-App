import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';

const DashboardContext = createContext(null);

export function DashboardProvider({ children }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const dateRef = useRef(undefined); // undefined = server's "today"

  const load = useCallback(async (date) => {
    if (date !== undefined) dateRef.current = date;
    setLoading(true);
    try {
      const d = await api.dashboard(dateRef.current);
      setData(d);
      setError('');
      return d;
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const value = useMemo(
    () => ({ data, loading, error, load, refresh: () => load().catch(() => {}) }),
    [data, loading, error, load]
  );
  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export const useDashboard = () => useContext(DashboardContext);
