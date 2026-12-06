import { useState } from 'react';
import { Link } from 'react-router-dom';
import { loadCurrentUser } from '@/features/authByEmail';
import { routes } from '@/shared/config';
import { usePageTitle, useMinimumLoading } from '@/shared/lib';
import { Inline, Page, Stack, Icon, Tabs, LoadingState } from '@/shared/ui';
import { useAdminData } from '../model/useAdminData';
import { Result } from './AdminCommon';
import { EquipmentAdmin } from './EquipmentAdmin';
import { ExerciseAdmin } from './ExerciseAdmin';
import { ModerationAdmin } from './ModerationAdmin';
import { AuditAdmin, StatsAdmin } from './StatsAdmin';
import { VenuesAdmin } from './VenuesAdmin';
import { texts } from '../texts';

const tabItems = [texts.ploschadki, texts.oborudovanie, texts.uprazhneniya, texts.moderatsiya, texts.statistika, texts.zhurnalDeystviy];

export function AdminPage() {
  usePageTitle(texts.upravlenieKatalogom);
  const [tab, setTab] = useState(0);
  const current = useAdminData(loadCurrentUser);
  const admin = current.data?.role === 'content_admin';
  const customer = current.data?.role === 'customer_representative';

  const showLoading = useMinimumLoading(current.data === undefined && !current.error);
  return (
    <Page className="rise">
      <Inline className="between wrap">
        <h1 className="h1">{customer ? texts.statistika : texts.upravlenieKatalogom}</h1>
        <Link className="btn ghost sm" to={routes.profile}><Icon name="back" size="s" />{texts.vProfil}</Link>
      </Inline>
      <Result error={current.error} />
      {showLoading && <LoadingState message={texts.proveryaemDostup} />}
      {!showLoading && current.data === null && <p>{texts.chtobyOtkrytEtotRazdel}<Link to={routes.login}>{texts.voydite}</Link>{texts.symbol}</p>}
      {!showLoading && current.data && !admin && !customer && <p role="alert">{texts.uVasheyRoliNetDostupaK}</p>}
      {!showLoading && customer && <StatsAdmin />}
      {!showLoading && admin && (
        <>
          <Tabs label={texts.razdely} idPrefix="admin" tabs={tabItems} value={tab} onChange={setTab} />
          <Stack className="g8" role="tabpanel" id="adminPanel" aria-labelledby={'adminTab' + tab} key={tab}>
            {tab === 0 && <VenuesAdmin />}
            {tab === 1 && <EquipmentAdmin />}
            {tab === 2 && <ExerciseAdmin />}
            {tab === 3 && <ModerationAdmin />}
            {tab === 4 && <StatsAdmin />}
            {tab === 5 && <AuditAdmin />}
          </Stack>
        </>
      )}
    </Page>
  );
}
