import { useMinimumLoading } from '@/shared/lib';
import { Metric, Card, Grid, RowItem, LoadingState } from '@/shared/ui';
import { useCallback, useState, type FormEvent } from 'react';
import { adminApi } from '../model/api';
import { useAdminData } from '../model/useAdminData';
import { Result } from './AdminCommon';
import { texts } from '../texts';

const date = (value: Date) => value.toLocaleDateString('sv-SE', { timeZone: 'Europe/Moscow' });

export function StatsAdmin() {
  const [period, setPeriod] = useState(() => {
    const now = new Date();
    return { start: date(new Date(now.getTime() - 29 * 86_400_000)), end: date(now) };
  });
  const [error, setError] = useState('');
  const loader = useCallback((signal: AbortSignal) => adminApi.stats(period.start, period.end, signal), [period]);
  const statistics = useAdminData(loader);

  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const start = String(values.get('start'));
    const end = String(values.get('end'));
    if (start > end) {
      setError(texts.konechnayaDataDolzhnaBytNeRanshe);
      return;
    }
    setError(''); setPeriod({ start, end });
  }

  const showLoading = useMinimumLoading(!statistics.data && !statistics.error);
  return (
    <>
      <form className="card row wrap g8" onSubmit={filter}>
        <label>{texts.s}<input className="input" type="date" name="start" required defaultValue={period.start} /></label>
        <label>{texts.po}<input className="input" type="date" name="end" required defaultValue={period.end} /></label>
        <button className="btn primary" type="submit">{texts.pokazatStatistiku}</button>
        <span className="small muted">{texts.chasovoyPoyasMoskva}</span>
      </form>
      <Result error={error || statistics.error} />
      {showLoading && <LoadingState message={texts.zagruzhaemStatistiku} />}
      {!showLoading && statistics.data && (
        <>
          <Grid className="g2">
            <Card className="stat"><span>{texts.zavershyonnykhTrenirovok}</span><Metric>{statistics.data.total_workouts}</Metric></Card>
            <Card className="stat"><span>{texts.sformirovanoProgramm}</span><Metric>{statistics.data.total_programmes}</Metric></Card>
          </Grid>
          <section className="card col g8">
            <h2 className="h3">{texts.poPloschadkam}</h2>
            {!statistics.data.venues.length && <p>{texts.zaVybrannyyPeriodDannykhNet}</p>}
            {statistics.data.venues.map((item) => (
              <RowItem className="wrap" key={item.id}>
                <b className="grow">{item.name}</b><span>{texts.trenirovok}{item.workouts}{texts.programm}{item.programmes}</span>
              </RowItem>
            ))}
          </section>
          <section className="card col g8">
            <h2 className="h3">{texts.poUprazhneniyam}</h2>
            {!statistics.data.exercises.length && <p>{texts.zaVybrannyyPeriodDannykhNet}</p>}
            {statistics.data.exercises.map((item) => (
              <RowItem className="wrap" key={item.id}>
                <b className="grow">{item.name}</b>
                <span>{texts.trenirovok}{item.workouts}{texts.podkhodov}{item.sets}{texts.separator}{item.volume} {item.unit === 'seconds' ? texts.s2 : texts.povt}</span>
              </RowItem>
            ))}
          </section>
        </>
      )}
    </>
  );
}

export { AuditAdmin } from './AuditAdmin';
