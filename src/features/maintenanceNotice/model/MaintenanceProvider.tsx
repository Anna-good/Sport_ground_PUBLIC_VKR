import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { texts } from '../texts';

interface MaintenanceValue {
  hidden: boolean;
  hide: () => void;
}

const MaintenanceContext = createContext<MaintenanceValue | null>(null);

export function MaintenanceProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const hide = useCallback(() => setHidden(true), []);
  const value = useMemo(() => ({ hidden, hide }), [hidden, hide]);
  return <MaintenanceContext.Provider value={value}>{children}</MaintenanceContext.Provider>;
}

export function useMaintenance(): MaintenanceValue {
  const ctx = useContext(MaintenanceContext);
  if (!ctx) throw new Error(texts.usemaintenanceDolzhenIspolzovatsyaVnutriMaintenanceprovider);
  return ctx;
}
