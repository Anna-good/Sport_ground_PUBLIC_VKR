import type { ReactNode } from 'react';
import { HashRouter } from 'react-router-dom';
import { MaintenanceProvider } from '@/features/maintenanceNotice';
import { ThemeProvider } from '@/features/themeSwitch';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <MaintenanceProvider>
        <HashRouter>{children}</HashRouter>
      </MaintenanceProvider>
    </ThemeProvider>
  );
}
