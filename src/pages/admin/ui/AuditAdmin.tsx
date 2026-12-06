import { useMinimumLoading } from '@/shared/lib';
import { RowItem, LoadingState } from '@/shared/ui';
import { useCallback, useState } from 'react';
import { adminApi } from '../model/api';
import { useAdminData } from '../model/useAdminData';
import { Pager, Result } from './AdminCommon';
import { texts } from '../texts';

const actionLabels: Record<string, string> = {
  create: texts.sozdanie, edit: texts.izmenenie, archive: texts.arkhivirovanie, import: texts.import,
  approved: texts.odobrenie, rejected: texts.otklonenie,
};

const entityLabels: Record<string, string> = { venue: texts.ploschadka, equipment: texts.tipOborudovaniya, exercise: texts.uprazhnenie, report: texts.soobschenie };

export function AuditAdmin() {
  const [page, setPage] = useState(1);
  const loader = useCallback((signal: AbortSignal) => adminApi.audit(page, signal), [page]);
  const audit = useAdminData(loader);

  const showLoading = useMinimumLoading(!audit.data && !audit.error);
  return (
    <>
      <Result error={audit.error} />
      {showLoading && <LoadingState message={texts.zagruzhaemZhurnalDeystviy} />}
      {!showLoading && audit.data && (
        <>
          <section className="card col g8">
            <h2 className="h3">{texts.zhurnalDeystviy}</h2>
            {!audit.data.items.length && <p>{texts.deystviyEschyoNet}</p>}
            {audit.data.items.map((entry) => (
              <RowItem className="wrap" key={entry.id}>
                <span className="grow">
                  <b>{actionLabels[entry.action] ?? entry.action}{texts.separator}{entityLabels[entry.entity] ?? entry.entity} {entry.entity_id}</b>
                  <br /><small>{new Date(entry.created_at).toLocaleString('ru-RU')}
                    {' · '}{entry.actor_id === null ? texts.akkauntUdalyon : texts.administrator + entry.actor_id}</small>
                </span>
                {typeof entry.details.equipment_code === 'string' && <span>{texts.snaryad}{entry.details.equipment_code}</span>}
              </RowItem>
            ))}
          </section>
          <Pager page={audit.data.page} pages={audit.data.pages} onPage={setPage} />
        </>
      )}
    </>
  );
}
