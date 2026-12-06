import { useLocation } from 'react-router-dom';
import { Icon } from '@/shared/ui';
import { useMaintenance } from '../model/MaintenanceProvider';
import { Notice } from './Notice';
import { texts } from '../texts';

/** Полоса «Технические работы». Показывается на экранах «Уведомления» и «Технические работы». */
export function MaintenanceBanner() {
  const { pathname } = useLocation();
  const { hidden, hide } = useMaintenance();
  const seg = pathname.split('/')[1] ?? '';
  if (hidden || (seg !== 'banners' && seg !== 'maintenance')) return null;
  return (
    <Notice role="status">
      <Icon name="wrench" />
      <span className="small">
        <b style={{ display: 'inline' }}>{texts.tekhnicheskieRabotySegodnyaS0300}</b>{texts.servisMozhetBytNedostupenTrenirovkiSokhranyatsya}</span>
      <button type="button" className="x" onClick={hide} aria-label={texts.zakrytSoobschenie} style={{ margin: '0 0 0 8px' }}>
        <Icon name="x" />
      </button>
    </Notice>
  );
}
