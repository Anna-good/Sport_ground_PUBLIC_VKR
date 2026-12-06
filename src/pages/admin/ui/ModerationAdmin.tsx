import { useMinimumLoading } from '@/shared/lib';
import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { routes } from '@/shared/config';
import { Fill, LoadingState } from '@/shared/ui';
import { adminApi, reportKinds, type Report, type ReportStatus } from '../model/api';
import { useAdminData } from '../model/useAdminData';
import { Pager, Result } from './AdminCommon';
import { DecisionForm } from './DecisionForm';
import { texts } from '../texts';

const reportStatusLabels = { pending: texts.ozhidaetProverki, approved: texts.odobreno, rejected: texts.otkloneno };

export function ModerationAdmin() {
  const [status, setStatus] = useState<ReportStatus>('pending');
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState('');
  const [review, setReview] = useState<Report>();
  const loader = useCallback((signal: AbortSignal) => adminApi.reports(status, page, signal), [status, page]);
  const queue = useAdminData(loader);

  const showLoading = useMinimumLoading(!queue.data && !queue.error);
  return (
    <>
      <Result error={queue.error} notice={notice} />
      <label>{texts.statusSoobscheniy}<select className="input" value={status} onChange={(event) => {
          setStatus(event.target.value as ReportStatus); setPage(1);
        }}>
          {Object.entries(reportStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {showLoading && <LoadingState message={texts.zagruzhaemSoobscheniya} />}
      {!showLoading && queue.data && (
        <>
          <section className="card col g8">
            {!queue.data.items.length && <p>{texts.vEtoyOcherediNetSoobscheniy}</p>}
            {queue.data.items.map((report) => (
              <article className="rowItem wrap" key={report.id}>
                <Fill>
                  <b>{texts.symbol2}{report.id}{texts.separator}{reportKinds[report.kind]}{texts.separator}{report.equipment}</b>
                  <p><Link to={routes.venue(String(report.venue_id))}>{report.venue}</Link>{texts.separator}{new Date(report.created_at).toLocaleString('ru-RU')}</p>
                  {report.comment && <p>{report.comment}</p>}
                  {report.moderated_at && (
                    <p className="small muted">{reportStatusLabels[report.status]}{texts.separator}{new Date(report.moderated_at).toLocaleString('ru-RU')}
                      {report.moderator_id !== null && texts.administrator2 + report.moderator_id}
                      {report.decision_note && ' · ' + report.decision_note}
                    </p>
                  )}
                </Fill>
                {report.status === 'pending' && <button type="button" className="btn primary sm" onClick={() => setReview(report)}>{texts.rassmotret}</button>}
              </article>
            ))}
          </section>
          <Pager page={queue.data.page} pages={queue.data.pages} onPage={setPage} />
        </>
      )}
      {review && <DecisionForm report={review} onClose={() => setReview(undefined)}
        onDone={(message) => { setReview(undefined); setNotice(message); queue.reload(); }} />}
    </>
  );
}
