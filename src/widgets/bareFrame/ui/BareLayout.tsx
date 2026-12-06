import { Outlet } from 'react-router-dom';
import { MaintenanceBanner } from '@/features/maintenanceNotice';
import { LayoutFrame, ScrollMain } from '@/shared/ui';

/** Каркас экранов без навигации: загрузка, вход, регистрация, документы, ошибки. */
export function BareLayout() {
  return (
    <LayoutFrame style={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <MaintenanceBanner />
      <ScrollMain>
        <Outlet />
      </ScrollMain>
    </LayoutFrame>
  );
}
